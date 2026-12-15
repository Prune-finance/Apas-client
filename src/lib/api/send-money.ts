import { sendMoneyApi } from "./clients";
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

// The three actions below need an Idempotency-Key (400 without it). Call each
// once per button press: postIdempotent makes the key and reuses it only for
// that request's own retries (409 still processing, no answer).

/**
 * The final submit: POST /send-money/transfers/:id/virtual-account with the bank the
 * sender pays into and their PIN. Returns the updated transfer.
 */
export async function submitTransfer(
  transferId: string,
  body: { collectionBankId: string; pin: string },
) {
  const { data } = await postIdempotent<{ message: string; data: Transfer }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/virtual-account`,
    body,
  );
  return data.data;
}

/** POST /send-money/transfers/:id/submit. Returns the updated transfer. */
export async function submitTransferDraft(
  transferId: string,
  body: Record<string, unknown> = {},
) {
  const { data } = await postIdempotent<{ message: string; data: Transfer }>(
    sendMoneyApi,
    `/send-money/transfers/${transferId}/submit`,
    body,
  );
  return data.data;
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
