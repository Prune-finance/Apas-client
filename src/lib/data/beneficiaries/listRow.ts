// The beneficiaries table's cells. Category and last payment aren't in the
// API yet: these read them if a response sends them (as a few likely shapes),
// so the columns fill in without a code change; until then they show "—".
import dayjs from "dayjs";
import type { SavedBeneficiary } from "./types";

const text = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : null;

const record = (v: unknown) =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : null;

/** The bank on the top line ("Chase Bank"); the mobile operator for a wallet. */
export const bankOf = (b: SavedBeneficiary) => b.bankName || b.mobileOperator || null;

/** The account number under it; the IBAN or wallet when there's no number. */
export const accountOf = (b: SavedBeneficiary) =>
  b.accountNumber || b.accountIban || b.walletId || null;

/** "Individual" / "Business" (the API's COMPANY). */
export const typeLabel = (b: SavedBeneficiary) =>
  b.type === "COMPANY" ? "Business" : "Individual";

/** The category's name: `category` as text or { name }, or `categoryName`. */
export function categoryOf(b: SavedBeneficiary): string | null {
  return (
    text(b.category) ?? text(record(b.category)?.name) ?? text(b.categoryName) ?? null
  );
}

/** The badge colour: Vendor green, Partner yellow, anything else grey. */
export function categoryTone(name: string) {
  const key = name.toLowerCase();
  if (key.startsWith("vendor")) return "vendor";
  if (key.startsWith("partner")) return "partner";
  return "neutral";
}

export type LastPayment = { amount: string; currency: string; at: dayjs.Dayjs | null };

/**
 * The last payment: `lastPayment` { amount, currency, createdAt | date | paidAt },
 * or flat lastPaymentAmount / lastPaymentCurrency / lastPaymentAt.
 */
export function lastPaymentOf(b: SavedBeneficiary, fallbackCurrency: string): LastPayment | null {
  const nested = record(b.lastPayment);
  const amount = text(nested?.amount) ?? text(b.lastPaymentAmount);
  if (!amount) return null;
  const currency = text(nested?.currency) ?? text(b.lastPaymentCurrency) ?? fallbackCurrency;
  const when =
    text(nested?.createdAt) ?? text(nested?.date) ?? text(nested?.paidAt) ?? text(b.lastPaymentAt);
  const at = when ? dayjs(when) : null;
  return { amount, currency, at: at?.isValid() ? at : null };
}

/** "1,500.00": the API's amount string with separators and 2 decimals, no float maths. */
export function amountText(amount: string) {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(amount.trim());
  if (!m) return amount;
  const [, sign, int, dec = ""] = m;
  return `${sign}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${dec.slice(0, 2).padEnd(2, "0")}`;
}

/** "₦15,000,000.00": the currency's symbol where there's a short one, else "15,000,000.00 NGN". */
export function money(amount: string, currency: string) {
  const symbol = (() => {
    try {
      const part = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "narrowSymbol" })
        .formatToParts(0)
        .find((p) => p.type === "currency")?.value;
      return part && part !== currency ? part : null;
    } catch {
      return null;
    }
  })();
  return symbol ? `${symbol}${amountText(amount)}` : `${amountText(amount)} ${currency}`;
}

/** "10:00AM" today (as in the design); "18 Dec 2026" on another day. */
export const paidAtText = (at: dayjs.Dayjs) =>
  at.isSame(dayjs(), "day") ? at.format("h:mmA") : at.format("DD MMM YYYY");

/** "Chase Bank, account 483920117, routing 021000021" for the beneficiary page's header. */
export function accountSummary(b: SavedBeneficiary) {
  const parts = [bankOf(b)];
  if (b.accountNumber) parts.push(`account ${b.accountNumber}`);
  else if (b.accountIban) parts.push(`IBAN ${b.accountIban}`);
  else if (b.walletId) parts.push(`wallet ${b.walletId}`);
  if (b.sortCode) parts.push(`sort code ${b.sortCode}`);
  else if (b.routingNumber) parts.push(`routing ${b.routingNumber}`);
  else if (b.swiftBic) parts.push(`SWIFT ${b.swiftBic}`);
  return parts.filter(Boolean).join(", ");
}
