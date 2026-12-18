// Formatting for the dashboard endpoints' numbers, which come as strings
// ("10000.00", "1900.00000000"). They are formatted as text, never through JS
// floats, so no amount is rounded on the way to the screen.
import type {
  BreakdownPeriod,
  DashboardCurrency,
  DashboardTransactionStatus,
  VolumePeriod,
} from "./types";
import type { Tone } from "@/lib/data/transactions/status";

const NUMBER = /^(-?)(\d+)(?:\.(\d+))?$/;

/** "1900.00" → "1,900.00"; with trimZeros, "1900.00" → "1,900". Not a number: as it is. */
export function groupDigits(value: string | null | undefined, { trimZeros = false } = {}) {
  if (value == null || value.trim() === "") return "—";
  const m = NUMBER.exec(value.trim());
  if (!m) return value;
  const [, sign, int, dec] = m;
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const decimals = dec && !(trimZeros && /^0+$/.test(dec)) ? `.${dec}` : "";
  return `${sign}${grouped}${decimals}`;
}

/** "£" for GBP; the code itself when the browser has no symbol for it. */
export function symbolFor(code: string) {
  try {
    const part = new Intl.NumberFormat("en", {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((p) => p.type === "currency");
    return part?.value ?? code;
  } catch {
    return code;
  }
}

/** "£10,000.00", "-₦1,500.00", "GHS 12,000.00" (a code, not a symbol, gets a space). */
export function moneyText(
  amount: string | null | undefined,
  currency: string | Pick<DashboardCurrency, "code" | "symbol">,
  options?: { trimZeros?: boolean },
) {
  if (amount == null || amount === "") return "—";
  const code = typeof currency === "string" ? currency : currency.code;
  const symbol = (typeof currency === "string" ? "" : currency.symbol) || symbolFor(code);
  const text = groupDigits(amount, options);
  const negative = text.startsWith("-");
  const digits = negative ? text.slice(1) : text;
  const gap = /^[A-Z]{2,}$/.test(symbol) ? " " : "";
  return `${negative ? "-" : ""}${symbol}${gap}${digits}`;
}

/** "-1.00" → "1", "1.50" → "1.5": the size of a change, for a badge with its own arrow. */
export function percentText(value: string) {
  const m = NUMBER.exec(value.trim());
  if (!m) return value;
  const dec = (m[3] ?? "").replace(/0+$/, "");
  return `${m[2]}${dec ? `.${dec}` : ""}`;
}

/** The Transaction Volume dropdown (7D and 30D draw a bar per day, the rest a bar per month). */
export const VOLUME_PERIODS: { value: VolumePeriod; label: string }[] = [
  { value: "12M", label: "12 months" },
  { value: "6M", label: "6 months" },
  { value: "3M", label: "3 months" },
  { value: "30D", label: "30 days" },
  { value: "7D", label: "7 days" },
];

/** The breakdown dropdown: today, since Monday, since the 1st, since 1 January. */
export const BREAKDOWN_PERIODS: { value: BreakdownPeriod; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

/** Currencies offered for the volume chart, before any the company has used. */
export const VOLUME_CURRENCIES = ["GBP", "USD", "EUR", "NGN"];

export const TRANSACTION_STATUS: Record<
  DashboardTransactionStatus,
  { label: string; tone: Tone }
> = {
  SUCCESSFUL: { label: "Successful", tone: "success" },
  PENDING: { label: "Pending", tone: "warning" },
  FAILED: { label: "Failed", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  REVERSED: { label: "Reversed", tone: "purple" },
};
