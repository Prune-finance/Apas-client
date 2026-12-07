import axios from "axios";
import createAxiosInstance from "@/lib/axios";
import { parseError } from "@/lib/actions/auth";

// Same service as the rest of /send-money (NEXT_PUBLIC_SEND_MONEY_URL, else accounts)
const api = createAxiosInstance("sendMoney");

type Address = {
  line1: string;
  line2?: string | null;
  city: string;
  postalCode: string;
  country: string;
};

export interface TransferBeneficiary {
  savedBeneficiaryId: string | null;
  save: boolean;
  type: "COMPANY" | "INDIVIDUAL";
  accountName: string;
  accountNumber: string | null;
  iban: string | null;
  sortCode: string | null;
  routingNumber: string | null;
  swiftBic: string | null;
  bankName: string | null;
  bankAddress: string | null;
  bankCountry: string | null;
  address: Address | null;
}

/** POST /send-money/transfers body. */
export interface TransferRequest {
  sourceCurrency: string;
  targetCurrency: string;
  /** "1500000.00": the sent amount when fixedSide is SEND, the received one for RECEIVE */
  amount: string;
  fixedSide: "SEND" | "RECEIVE";
  beneficiary: TransferBeneficiary;
  narration: string | null;
  intermediaryBank: { bankName: string; bic: string; accountNumber: string; country: string } | null;
  ultimateDebtor: { name: string; address: Address | null } | null;
  sender: {
    name: string;
    tradingName: string | null;
    address: string | null;
    country: string | null;
    email: string | null;
    phone: string | null;
  };
  documents: { id: string; kind: string; number: string }[];
}

export interface TimelineEntry {
  key: string;
  label: string;
  status: string;
  at: string | null;
}

/** The transfer as the API returns it (a DRAFT right after saving). */
export interface Transfer extends Omit<TransferRequest, "documents"> {
  id: string;
  reference: string;
  status: string;
  documents: {
    id: string;
    purpose: string;
    kind: string | null;
    number: string | null;
    fileName: string;
    mimeType: string;
    size: number;
    transferId: string | null;
    uploadedAt: string;
  }[];
  proofOfPayment: unknown[];
  figures: unknown;
  collectionBank: unknown;
  virtualAccount: unknown;
  timeline: TimelineEntry[];
  paymentConfirmedAt: string | null;
  cancelledAt: string | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

/** Saves the transfer as a draft (POST /send-money/transfers → status DRAFT). */
export async function saveTransferDraft(body: TransferRequest) {
  const { data } = await api.post<{ message: string; data: Transfer }>("/send-money/transfers", body);
  return data.data;
}

/**
 * A bank the sender pays into (GET /send-money/collection-banks). No sample
 * response was shared, so the common field names are all accepted.
 */
export interface CollectionBank {
  id: string;
  name: string;
  logo: string | null;
  feePercent: number | null;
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

export async function fetchCollectionBanks(params: { currency?: string; transferId?: string }) {
  const { data } = await api.get<{ data: unknown }>("/send-money/collection-banks", { params });
  const raw = data?.data;
  const list = Array.isArray(raw)
    ? raw
    : ((raw as { banks?: unknown[]; collectionBanks?: unknown[] })?.banks ??
      (raw as { collectionBanks?: unknown[] })?.collectionBanks ??
      []);
  return (list as RawBank[]).map(toCollectionBank).filter((b): b is CollectionBank => !!b);
}

/**
 * The final submit: POST /send-money/transfers/:id/submit with the bank the
 * sender pays into and their PIN. Returns the updated transfer.
 */
export async function submitTransfer(transferId: string, body: { collectionBankId: string; pin: string }) {
  const { data } = await api.post<{ message: string; data: Transfer }>(
    `/send-money/transfers/${transferId}/submit`,
    body
  );
  return data.data;
}

/**
 * The business sending the money (GET /send-money/sender-profile). No sample
 * response yet: read with the same names as `sender` in the transfer body,
 * and the address may be one line or split into parts.
 */
export interface SenderProfile {
  name: string;
  tradingName: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  /** one line, as the transfer body sends it */
  address: string | null;
  /** the parts, for the form's address fields */
  addressParts: { line1: string; line2: string; city: string; postalCode: string; country: string };
}

export async function fetchSenderProfile(): Promise<SenderProfile> {
  const { data } = await api.get<{ data: unknown }>("/send-money/sender-profile");
  const root = (data?.data ?? {}) as Record<string, unknown>;
  const p = ((root.sender ?? root.profile ?? root) as Record<string, unknown>) || {};
  const text = (...keys: string[]) => {
    for (const k of keys) if (typeof p[k] === "string" && p[k]) return (p[k] as string).trim();
    return "";
  };
  const rawAddress = p.address;
  const parts =
    rawAddress && typeof rawAddress === "object"
      ? (rawAddress as Record<string, unknown>)
      : {};
  const part = (...keys: string[]) => {
    for (const k of keys) if (typeof parts[k] === "string" && parts[k]) return (parts[k] as string).trim();
    return "";
  };
  const country = text("country", "countryCode") || part("country", "countryCode");
  const addressParts = {
    line1: part("line1", "street", "addressLine1") || (typeof rawAddress === "string" ? rawAddress.trim() : ""),
    line2: part("line2", "addressLine2"),
    city: part("city") || text("city"),
    postalCode: part("postalCode", "postCode", "zipCode") || text("postalCode", "zipCode"),
    country,
  };
  const oneLine =
    typeof rawAddress === "string"
      ? rawAddress.trim()
      : [addressParts.line1, addressParts.line2, addressParts.city, addressParts.postalCode]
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

/** The message for a failed call: validation `issues` first, else the API message. */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong. Try again.") {
  if (axios.isAxiosError(err)) {
    const issues = (err.response?.data as { issues?: { message?: string }[] })?.issues;
    const fromIssues = issues?.map((i) => i.message).filter(Boolean);
    if (fromIssues?.length) return fromIssues.join(". ");
  }
  return parseError(err) || fallback;
}
