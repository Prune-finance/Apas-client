// A transaction as the table shows it.
import dayjs from "dayjs";
import { TransactionType } from "@/lib/hooks/transactions";
import { STATUS, STATUS_API, StatusKey, Tone } from "./status";
import { TRANSFER_STATUS } from "./transfers";

/** The API's status back to ours ("CONFIRMED" → COMPLETED); unknown ones are shown as they come */
export function statusOf(raw: string | null | undefined): {
  key: StatusKey | null;
  label: string;
  tone: Tone;
} {
  const up = (raw ?? "").toUpperCase();
  const key =
    (Object.keys(STATUS_API) as StatusKey[]).find(
      (k) => STATUS_API[k] === up,
    ) ??
    (up === "SUCCESSFUL" || up === "SUCCESS"
      ? "COMPLETED"
      : (STATUS as Record<string, unknown>)[up]
        ? (up as StatusKey)
        : null);
  if (key) return { key, ...STATUS[key] };
  // send-money transfer statuses (Awaiting payment, In review, ...)
  const transfer = (TRANSFER_STATUS as Record<string, { label: string; tone: Tone }>)[up];
  if (transfer) return { key: null, ...transfer };
  const words = up.toLowerCase().replace(/_/g, " ");
  return {
    key: null,
    label: words ? words[0].toUpperCase() + words.slice(1) : "—",
    tone: "neutral",
  };
}

// ─── Rows ───

export type TransactionRow = {
  id: string;
  name: string;
  /** IBAN, account number or wallet */
  account: string;
  date: string;
  time: string;
  /** amount null: not priced yet (a draft), so only the currency is shown */
  from: { amount: number | null; currency: string } | null;
  to: { amount: number | null; currency: string } | null;
  status: ReturnType<typeof statusOf>;
  raw: TransactionType;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");

const num = (v: unknown) =>
  typeof v === "number"
    ? v
    : typeof v === "string" && v.trim()
      ? Number(v)
      : NaN;

/** One table row: the new transfer fields when the API sends them, else the old transaction's */
export function toRow(t: TransactionType): TransactionRow {
  const x = t as unknown as Record<string, unknown>;
  const credit = t.type === "CREDIT";

  // the other side of the payment: who was paid, or who paid in
  const beneficiary = (x.beneficiary ?? null) as Record<string, unknown> | null;
  const name =
    str(beneficiary?.accountName) ||
    (credit
      ? str(t.senderName)
      : str(t.recipientName) ||
        str(t.beneficiaryName) ||
        [str(t.destinationFirstName), str(t.destinationLastName)]
          .filter(Boolean)
          .join(" ")) ||
    "—";
  const account =
    str(beneficiary?.iban) ||
    str(beneficiary?.accountNumber) ||
    (credit
      ? str(t.senderIban) || str(t.senderAccountNumber) || str(t.senderWalletId)
      : str(t.recipientIban) ||
        str(t.beneficiaryAccountNumber) ||
        str(t.beneficiaryWalletId));

  // send-money transfers: source → target; plain transactions: one amount
  const sourceCurrency = str(x.sourceCurrency);
  const targetCurrency = str(x.targetCurrency);
  const sourceAmount = num(x.sourceAmount ?? x.sendAmount);
  const targetAmount = num(x.targetAmount ?? x.receiveAmount);
  const single = {
    amount: num(t.amount) || 0,
    currency: str(t.currencyType) || str(t.currency),
  };

  // a draft has only the side the sender typed (sendAmount/receiveAmount come
  // once it's priced): the other side still shows, as its currency alone
  const sendSide = Number.isNaN(sourceAmount) ? num(x.fixedSide === "SEND" ? x.amount : NaN) : sourceAmount;
  const receiveSide = Number.isNaN(targetAmount) ? num(x.fixedSide === "RECEIVE" ? x.amount : NaN) : targetAmount;
  const from = sourceCurrency
    ? { amount: Number.isNaN(sendSide) ? null : sendSide, currency: sourceCurrency }
    : single;
  const to = targetCurrency
    ? { amount: Number.isNaN(receiveSide) ? null : receiveSide, currency: targetCurrency }
    : null;

  const at = dayjs(t.createdAt);
  return {
    id: t.id,
    name,
    account,
    date: at.isValid() ? at.format("DD-MM-YYYY") : "—",
    time: at.isValid() ? at.format("h:mmA") : "",
    from: from.currency || from.amount ? from : null,
    to,
    status: statusOf(t.status),
    raw: t,
  };
}

/** "₦15,000,000" / "$10,000" (the code when the browser has no symbol) */
export function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en", { maximumFractionDigits: 2 })} ${currency}`.trim();
  }
}
