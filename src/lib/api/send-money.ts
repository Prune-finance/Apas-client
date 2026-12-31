import { sendMoneyApi } from "./clients";
import { isAxiosError } from "axios";
import { postIdempotent } from "./idempotency";
import { toCountryCode } from "@/lib/data/send-money/country";
import {
  CollectionBank,
  CurrencyAnchor,
  DocumentPurpose,
  RateDirection,
  SenderProfile,
  Transfer,
  TransferRequest,
  UploadedDocument,
} from "@/lib/data/send-money/types";

const ENDPOINT = "/send-money/currency-options";

/**
 * Uploads (saves) one document. Multipart: file + purpose, plus the kind and
 * number for a supporting document (the response echoes them back).
 */
export async function uploadSendMoneyDocument(
  file: File,
  purpose: DocumentPurpose = "SUPPORTING",
  details?: { kind: string; number: string },
) {
  const body = new FormData();
  body.append("file", file);
  body.append("purpose", purpose);
  if (details) {
    body.append("kind", details.kind);
    body.append("number", details.number);
  }
  const { data } = await sendMoneyApi.post<{ data: UploadedDocument }>(
    "/send-money/documents",
    body,
  );
  return data.data;
}

/** Removes an uploaded document (DELETE /send-money/documents/:id). */
export async function deleteSendMoneyDocument(id: string) {
  await sendMoneyApi.delete(`/send-money/documents/${id}`);
}

/** Saves the transfer as a draft (POST /send-money/transfers → status DRAFT). */
export async function saveTransferDraft(body: TransferRequest) {
  const { data } = await sendMoneyApi.post<{ message: string; data: Transfer }>(
    "/send-money/transfers",
    body,
  );
  return data.data;
}

type RawBank = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v ? v : null);

const toCollectionBank = (b: RawBank): CollectionBank | null => {
  const id = str(b.id) ?? str(b.bankId) ?? str(b.code);
  const name = str(b.name) ?? str(b.bankName);
  if (!id || !name) return null;
  const fee = b.feePercent ?? b.fee ?? b.transactionFee;
  return {
    id,
    name,
    logo: str(b.logo) ?? str(b.logoUrl) ?? str(b.image),
    feePercent: fee == null || fee === "" ? null : Number(fee),
  };
};

export async function fetchCollectionBanks(params: {
  currency?: string;
  transferId?: string;
}) {
  const { data } = await sendMoneyApi.get<{ data: unknown }>(
    "/send-money/collection-banks",
    { params },
  );
  const raw = data?.data;
  const list = Array.isArray(raw)
    ? raw
    : ((raw as { banks?: unknown[]; collectionBanks?: unknown[] })?.banks ??
      (raw as { collectionBanks?: unknown[] })?.collectionBanks ??
      []);
  return (list as RawBank[])
    .map(toCollectionBank)
    .filter((b): b is CollectionBank => !!b);
}

/** GET /send-money/transfers/:id: the transfer as it is now. */
export async function fetchTransfer(transferId: string) {
  const { data } = await sendMoneyApi.get<{ message: string; data: Transfer }>(
    `/send-money/transfers/${transferId}`,
  );
  return data.data;
}

/**
 * PATCH /send-money/transfers/:id: a draft's changes only, e.g.
 * { amount: "700.00", fixedSide: "RECEIVE" } or { intermediaryBank: null }.
 * Returns the draft as it is after.
 */
export async function updateTransferDraft(transferId: string, changes: Partial<TransferRequest>) {
  const { data } = await sendMoneyApi.patch<{ message: string; data: Transfer }>(
    `/send-money/transfers/${transferId}`,
    changes,
  );
  return data.data;
}

/** DELETE /send-money/transfers/:id: discards a draft (only a DRAFT can be). */
export async function discardTransferDraft(transferId: string) {
  const { data } = await sendMoneyApi.delete<{ message: string; data: { id: string } }>(
    `/send-money/transfers/${transferId}`,
  );
  return data.message || "Draft discarded";
}

/** One of the API's transfer statuses, for GET /send-money/transfers?status= */
export type TransferStatus =
  | "DRAFT"
  | "AWAITING_PAYMENT"
  | "PAYMENT_EXPIRED"
  | "VERIFYING_DEPOSIT"
  | "ACTION_REQUIRED"
  | "IN_REVIEW"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "REFUNDED";

const toCount = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

/** The list's tabs: GET /send-money/transfers?group= (each covers one or more statuses) */
export type TransferGroup = "SAVED" | "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED";

export type TransferListParams = {
  group?: TransferGroup;
  status?: TransferStatus;
  search?: string;
  /** a currency code, e.g. EUR */
  currency?: string;
  /** YYYY-MM-DD */
  from?: string;
  /** YYYY-MM-DD */
  to?: string;
  page: number;
  limit: number;
};

/**
 * GET /send-money/transfers?group=&status=&search=&currency=&from=&to=&page=&limit=
 * (limit 1 to 100). Empty filters are left off. `total` is the meta's count
 * when the API sends one, else null.
 */
export async function fetchTransfers(params: TransferListParams) {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  );
  const { data } = await sendMoneyApi.get<Record<string, unknown>>("/send-money/transfers", { params: query });
  const body = data as Record<string, unknown>;
  const inner = body.data as Record<string, unknown> | unknown[] | undefined;
  const transfers = (Array.isArray(inner) ? inner : (inner?.items ?? inner?.data ?? inner?.transfers ?? [])) as Transfer[];
  const meta = (body.meta ?? body.pagination ?? (Array.isArray(inner) ? null : inner?.meta) ?? {}) as Record<string, unknown>;
  const total = [meta.total, meta.totalItems, meta.count, meta.totalCount].map(toCount).find((n) => !Number.isNaN(n));
  return { transfers: Array.isArray(transfers) ? transfers : [], total: total ?? null };
}

const SUMMARY_KEYS = ["all", "thisMonth", "saved", "pending", "processing", "completed", "failed", "cancelled"] as const;
export type TransferSummary = Record<(typeof SUMMARY_KEYS)[number], number | null>;

/**
 * GET /send-money/transfers/summary: the Transactions page's card and tab
 * numbers. A number the API leaves out is null.
 */
export async function fetchTransferSummary(): Promise<TransferSummary> {
  const { data } = await sendMoneyApi.get<Record<string, unknown>>("/send-money/transfers/summary");
  const inner = data?.data;
  const body = (inner && typeof inner === "object" && !Array.isArray(inner) ? inner : data) as Record<string, unknown>;
  return Object.fromEntries(
    SUMMARY_KEYS.map((k) => {
      const n = toCount(body[k]);
      return [k, Number.isNaN(n) ? null : n];
    }),
  ) as TransferSummary;
}

// The actions below need an Idempotency-Key (400 without it). Call each once
// per button press: postIdempotent makes the key and reuses it only for that
// request's own retries (409 still processing, a timeout).

type AccountBody = { collectionBankId: string; pin: string };

/**
 * Step 4, POST /send-money/transfers/:id/submit with the bank the sender pays
 * into and their PIN. It creates the first virtual account; the transfer
 * comes back AWAITING_PAYMENT.
 */
export async function submitTransfer(transferId: string, body: AccountBody) {
  const { data } = await postIdempotent<{ message: string; data: Transfer }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/submit`,
    body,
  );
  return data.data;
}

/**
 * Step 6, only once the account expired unpaid (PAYMENT_EXPIRED):
 * POST /send-money/transfers/:id/virtual-account. Back to AWAITING_PAYMENT.
 */
export async function generateVirtualAccount(transferId: string, body: AccountBody) {
  const { data } = await postIdempotent<{ message: string; data: Transfer }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/virtual-account`,
    body,
  );
  return data.data;
}

/**
 * POST /send-money/transfers/:id/simulate-deposit { amount: "1562500.00" }:
 * records a test deposit of that amount (no real money moves). The whole amount
 * moves it to IN_REVIEW; less leaves it ACTION_REQUIRED. localhost:3000 and the dev site only:
 * see canSimulateDeposit(). Returns the transfer as it is after.
 */
export async function simulateDeposit(transferId: string, amount: number) {
  const { data } = await postIdempotent<{ message: string; data?: { simulated?: string; amount?: string; transfer?: Transfer } }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/simulate-deposit`,
    { amount: amount.toFixed(2) },
  );
  return { message: data.message, transfer: data.data?.transfer ?? null };
}

/** A 409's message, else null. */
const conflictOf = (err: unknown) =>
  isAxiosError(err) && err.response?.status === 409
    ? String((err.response.data as { message?: unknown })?.message ?? "")
    : null;

/**
 * An account to pay into: submit first, or a new virtual account once the
 * last one expired. If the API says the other call was the right one (409),
 * that one is made instead, as the endpoint guide says:
 * - submit: "already been submitted" → load the transfer (its account);
 *   "has expired, generate a new virtual account" → virtual-account
 * - virtual-account: "is a draft, submit it instead" → submit;
 *   "still open" → load the transfer (its account)
 */
export async function openPaymentAccount(
  transferId: string,
  body: AccountBody,
  { expired }: { expired: boolean },
) {
  try {
    return expired
      ? await generateVirtualAccount(transferId, body)
      : await submitTransfer(transferId, body);
  } catch (err) {
    const conflict = conflictOf(err);
    if (conflict == null) throw err;
    if (!expired && /already been submitted/i.test(conflict)) return fetchTransfer(transferId);
    if (!expired && /expired/i.test(conflict)) return generateVirtualAccount(transferId, body);
    if (expired && /is a draft/i.test(conflict)) return submitTransfer(transferId, body);
    if (expired && /still open/i.test(conflict)) return fetchTransfer(transferId);
    throw err;
  }
}

/**
 * POST /send-money/transfers/:id/confirm-payment: the sender says they've paid
 * (e.g. with the proof of payment's document id). Returns the updated transfer.
 */
export async function confirmTransferPayment(
  transferId: string,
  body: Record<string, unknown> = {},
) {
  const { data } = await postIdempotent<{ message: string; data: Transfer }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/confirm-payment`,
    body,
  );
  return data.data;
}

export async function fetchSenderProfile(): Promise<SenderProfile> {
  const { data } = await sendMoneyApi.get<{ data: unknown }>(
    "/send-money/sender-profile",
  );
  const root = (data?.data ?? {}) as Record<string, unknown>;
  const p =
    ((root.sender ?? root.profile ?? root) as Record<string, unknown>) || {};
  const text = (...keys: string[]) => {
    for (const k of keys)
      if (typeof p[k] === "string" && p[k]) return (p[k] as string).trim();
    return "";
  };
  const rawAddress = p.address;
  const parts =
    rawAddress && typeof rawAddress === "object"
      ? (rawAddress as Record<string, unknown>)
      : {};
  const part = (...keys: string[]) => {
    for (const k of keys)
      if (typeof parts[k] === "string" && parts[k])
        return (parts[k] as string).trim();
    return "";
  };
  // a code, e.g. "NG", even when the profile gives the name
  const country = toCountryCode(
    text("countryCode") ||
      part("countryCode") ||
      text("country") ||
      part("country"),
  );
  const addressParts = {
    line1:
      part("line1", "street", "addressLine1") ||
      (typeof rawAddress === "string" ? rawAddress.trim() : ""),
    line2: part("line2", "addressLine2"),
    city: part("city") || text("city"),
    postalCode:
      part("postalCode", "postCode", "zipCode") ||
      text("postalCode", "zipCode"),
    country,
  };
  const oneLine =
    typeof rawAddress === "string"
      ? rawAddress.trim()
      : [
          addressParts.line1,
          addressParts.line2,
          addressParts.city,
          addressParts.postalCode,
        ]
          .filter(Boolean)
          .join(", ");
  return {
    name: text("name", "businessName", "companyName"),
    tradingName: text("tradingName") || null,
    email: text("email", "businessEmail") || null,
    phone: text("phone", "phoneNumber") || null,
    country: country || null,
    address: oneLine || null,
    addressParts,
  };
}

/** GET /send-money/currencies: every currency that can be sent or received ({ send, receive }). */
export const fetchSendMoneyCurrencies = () =>
  sendMoneyApi.get<{ data: unknown }>("/send-money/currencies");

/** GET /send-money/currency-options?from= (or ?to=): what the picked currency pairs with. */
export const fetchCurrencyOptions = (anchor: CurrencyAnchor) =>
  sendMoneyApi.get<{ data: unknown }>(ENDPOINT, {
    params: { [anchor.side]: anchor.code },
  });

/** GET /send-money/rates?from=&to= */
export const fetchRates = (from: string | null, to: string | null) =>
  sendMoneyApi.get<{ data: { directions: RateDirection[] } }>(
    "/send-money/rates",
    { params: { from, to } },
  );
