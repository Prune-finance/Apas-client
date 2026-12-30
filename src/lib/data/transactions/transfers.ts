// Send-money transfers (GET /send-money/transfers) shown on the Transactions page.
import type { TransferGroup, TransferStatus, TransferSummary } from "@/lib/api/send-money";
import type { Transfer } from "@/lib/data/send-money/types";
import type { TransactionType } from "@/lib/hooks/transactions.types";
import type { Tone } from "./status";

/**
 * The tabs over the table (Figma: All, Saved, Pending, Processing, Completed,
 * Failed): the group each lists (GET /send-money/transfers?group=) and its
 * number in GET /send-money/transfers/summary.
 */
export const TRANSFER_PILLS = [
  { key: "SAVED", label: "Saved", summary: "saved" },
  { key: "PENDING", label: "Pending", summary: "pending" },
  { key: "PROCESSING", label: "Processing", summary: "processing" },
  { key: "COMPLETED", label: "Completed", summary: "completed" },
  { key: "FAILED", label: "Failed", summary: "failed" },
] as const satisfies readonly { key: TransferGroup; label: string; summary: keyof TransferSummary }[];
export type TransferPill = (typeof TRANSFER_PILLS)[number]["key"];

/** The statuses whose receipt can be downloaded from the list; the rest show no button */
export const RECEIPT_STATUSES: TransferStatus[] = ["IN_REVIEW", "CANCELLED", "COMPLETED", "FAILED"];
export const hasReceipt = (status?: string | null) =>
  RECEIPT_STATUSES.includes((status ?? "").toUpperCase() as TransferStatus);

/** Labels and tones for the transfer statuses the old list didn't have */
export const TRANSFER_STATUS: Partial<Record<TransferStatus, { label: string; tone: Tone }>> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  AWAITING_PAYMENT: { label: "Awaiting payment", tone: "warning" },
  PAYMENT_EXPIRED: { label: "Payment expired", tone: "danger" },
  VERIFYING_DEPOSIT: { label: "Verifying deposit", tone: "info" },
  ACTION_REQUIRED: { label: "Action required", tone: "danger" },
  IN_REVIEW: { label: "In review", tone: "accent" },
  REFUNDED: { label: "Refunded", tone: "purple" },
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

/**
 * A transfer in the shape the table, the drawer and the receipt read. The
 * transfer's own fields are kept too (sourceCurrency, beneficiary, ...).
 */
export function transferToTransaction(t: Transfer): TransactionType {
  const x = t as unknown as Record<string, unknown>;
  const b = (t.beneficiary ?? {}) as Partial<Transfer["beneficiary"]>;
  const amount = num(t.amount);
  // the side the sender fixed is `amount`; the other comes once it's priced
  const send = num(x.sendAmount ?? (t.fixedSide === "SEND" ? amount : NaN));
  const receive = num(x.receiveAmount ?? (t.fixedSide === "RECEIVE" ? amount : NaN));

  // the list sends just beneficiaryName; GET /send-money/transfers/:id the whole beneficiary
  const name = str(b.accountName) || str(x.beneficiaryName);

  return {
    ...x,
    id: t.id,
    accessId: "",
    type: "DEBIT",
    status: t.status,
    reference: t.reference,
    narration: t.narration ?? undefined,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    currencyType: t.sourceCurrency,
    amount: Number.isNaN(send) ? 0 : send,
    sendAmount: Number.isNaN(send) ? null : send,
    receiveAmount: Number.isNaN(receive) ? null : receive,
    senderName: str(t.sender?.name),
    recipientName: name,
    beneficiaryName: name,
    recipientIban: str(b.iban),
    recipientBic: str(b.swiftBic),
    beneficiaryAccountNumber: str(b.accountNumber) || str(b.iban),
    beneficiarySortCode: str(b.sortCode),
    beneficiaryInstitutionName: str(b.bankName),
    recipientBankAddress: str(b.bankAddress),
    recipientBankCountry: str(b.bankCountry),
  } as unknown as TransactionType;
}

const csvCell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The transfers as a CSV file, downloaded in the browser */
export function downloadTransfersCsv(transfers: Transfer[], name: string) {
  const head = ["Reference", "Date", "Beneficiary", "Account", "Send currency", "Send amount", "Receive currency", "Receive amount", "Status"];
  const rows = transfers.map((t) => {
    const r = transferToTransaction(t) as unknown as Record<string, unknown>;
    return [
      t.reference,
      t.createdAt,
      r.recipientName,
      r.recipientIban || r.beneficiaryAccountNumber,
      t.sourceCurrency,
      r.sendAmount,
      t.targetCurrency,
      r.receiveAmount,
      t.status,
    ];
  });
  const csv = [head, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}
