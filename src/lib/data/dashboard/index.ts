// Dashboard home: static content and helpers that turn transactions into the
// figures the sections show.
import dayjs from "dayjs";
import type { StaticImageData } from "next/image";
import type { TransactionType } from "@/lib/hooks/transactions";
import { statusOf } from "@/lib/data/transactions/transactionRow";
import { UserMainLinks, UserOtherLinks } from "@/lib/static";

import send01 from "@/assets/icons/dashboard/send-01.svg";
import usersPlus from "@/assets/icons/dashboard/users-plus.svg";
import clockFastForward from "@/assets/icons/dashboard/clock-fast-forward.svg";
import dataflow04 from "@/assets/icons/dashboard/dataflow-04.svg";
import alertsIcon from "@/assets/icons/dashboard/alerts.svg";
import categorizationIcon from "@/assets/icons/dashboard/categorization.svg";

export type QuickLink = {
  title: string;
  caption: string;
  href: string;
  icon: StaticImageData;
  tint: string;
};

/** The sidebar's route for a page, so the quick links go where the menu does. */
const sidebarLink = (text: string) => {
  const link = [...UserMainLinks, ...UserOtherLinks].find((l) => l.text === text)?.link;
  if (!link) throw new Error(`No sidebar page called "${text}"`);
  return link;
};

export const QUICK_LINKS: QuickLink[] = [
  {
    title: "Send Money",
    caption: "Transfer to beneficiaries",
    href: sidebarLink("Send Money"),
    icon: send01,
    tint: "#E8FAF0",
  },
  {
    title: "Save Beneficiary",
    caption: "Add new payment recipient",
    href: sidebarLink("Beneficiaries"),
    icon: usersPlus,
    tint: "#F2F7FF",
  },
  {
    title: "Transaction History",
    caption: "View all transactions",
    href: sidebarLink("Transactions"),
    icon: clockFastForward,
    tint: "#FFF9E6",
  },
  {
    title: "Roles & Permission",
    caption: "Manage access",
    href: sidebarLink("Roles and Permission"),
    icon: dataflow04,
    tint: "#F0EDFF",
  },
];

export type WhatsNewItem = {
  title: string;
  description: string;
  icon: StaticImageData;
  comingSoon?: boolean;
};

/** Product updates. Static until there's an API for them. */
export const WHATS_NEW: WhatsNewItem[] = [
  {
    title: "Custom Alerts",
    description:
      "Set up custom alerts for exchange rates, account activity, and more.",
    icon: alertsIcon,
    comingSoon: true,
  },
  {
    title: "Smart Categorization",
    description:
      "Automatic transaction categorization using AI to help you track spending.",
    icon: categorizationIcon,
  },
];

/** Bar and track colours per currency (others cycle through FALLBACK_COLORS). */
const CURRENCY_COLORS: Record<string, { bar: string; track: string }> = {
  NGN: { bar: "#039855", track: "#F6FEF9" },
  GBP: { bar: "#0065FF", track: "#E6F0FF" },
  EUR: { bar: "#D1B933", track: "#F9F6E6" },
  USD: { bar: "#F5827A", track: "#FEECEB" },
};
const FALLBACK_COLORS = [
  { bar: "#7A5AF8", track: "#F4F3FF" },
  { bar: "#F79009", track: "#FFFAEB" },
  { bar: "#06AED4", track: "#ECFDFF" },
];

export const colorsFor = (currency: string, index = 0) =>
  CURRENCY_COLORS[currency] ??
  FALLBACK_COLORS[index % FALLBACK_COLORS.length];

/** Names in the expense breakdown list (Figma: Euro, GBP, USD, NGN). */
export const CURRENCY_NAMES: Record<string, string> = {
  EUR: "Euro",
  GBP: "GBP",
  USD: "USD",
  NGN: "NGN",
};

/** Full names in the volume breakdown (Figma: Nigerian Naira, British Pounds, Euro, USD). */
export const CURRENCY_LONG_NAMES: Record<string, string> = {
  NGN: "Nigerian Naira",
  GBP: "British Pounds",
  EUR: "Euro",
  USD: "USD",
  GHS: "Ghanaian Cedi",
  CAD: "Canadian Dollar",
  AUD: "Australian Dollar",
  AED: "UAE Dirham",
};

/** Donut segment colours, in order (Figma expense breakdown). */
export const DONUT_COLORS = ["#039855", "#97AD05", "#003E9C", "#C6A700", "#F36960"];

export type Period = "Daily" | "Weekly" | "Monthly";
export const PERIODS: Period[] = ["Daily", "Weekly", "Monthly"];

export type VolumeRange = "12 months" | "6 months" | "3 months";
export const VOLUME_RANGES: VolumeRange[] = ["12 months", "6 months", "3 months"];

export const currencyOf = (trx: TransactionType) =>
  (trx.currencyType || trx.currency || "EUR").toUpperCase();

/** Completed (the API says CONFIRMED): only these count towards volumes. */
export const isSettled = (trx: TransactionType) =>
  statusOf(trx.status).key === "COMPLETED";

/** Still waiting on the user or on approval. */
export const isPending = (trx: TransactionType) => {
  const key = statusOf(trx.status).key;
  return key === "PENDING" || key === "PENDING_AUTHORISATION";
};

const since = (period: Period) =>
  dayjs()
    .startOf("day")
    .subtract(period === "Daily" ? 0 : period === "Weekly" ? 6 : 29, "day");

export type CurrencyTotal = {
  currency: string;
  amount: number;
  count: number;
  /** share of the transactions in the period, 0–100 */
  percent: number;
  bar: string;
  track: string;
};

/**
 * Totals per currency over a period, biggest share first. Amounts stay in
 * their own currency; shares are by number of transactions, since amounts in
 * different currencies can't be added up.
 */
export function totalsByCurrency(
  transactions: TransactionType[],
  period: Period,
  type?: "DEBIT" | "CREDIT",
): CurrencyTotal[] {
  const start = since(period);
  const totals = new Map<string, { amount: number; count: number }>();
  for (const trx of transactions) {
    if (type && trx.type !== type) continue;
    if (!isSettled(trx) || dayjs(trx.createdAt).isBefore(start)) continue;
    const key = currencyOf(trx);
    const t = totals.get(key) ?? { amount: 0, count: 0 };
    t.amount += Number(trx.amount) || 0;
    t.count += 1;
    totals.set(key, t);
  }
  const all = Array.from(totals.values()).reduce((n, t) => n + t.count, 0);
  return Array.from(totals.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .map(([currency, t], i) => ({
      currency,
      ...t,
      percent: all ? Math.round((t.count / all) * 100) : 0,
      ...colorsFor(currency, i),
    }));
}

/** Currencies that have transactions, most used first. */
export function currenciesIn(transactions: TransactionType[]) {
  const counts = new Map<string, number>();
  for (const trx of transactions) {
    const c = currencyOf(trx);
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);
}

/** Settled volume per month in one currency, oldest month first. */
export function monthlyVolume(
  transactions: TransactionType[],
  currency: string,
  range: VolumeRange,
) {
  const months = parseInt(range, 10);
  const first = dayjs().startOf("month").subtract(months - 1, "month");
  const buckets = Array.from({ length: months }, (_, i) => ({
    month: first.add(i, "month").format("MMM D, YYYY"),
    key: first.add(i, "month").format("YYYY-MM"),
    volume: 0,
  }));
  for (const trx of transactions) {
    if (currencyOf(trx) !== currency || !isSettled(trx)) continue;
    const bucket = buckets.find(
      (b) => b.key === dayjs(trx.createdAt).format("YYYY-MM"),
    );
    if (bucket) bucket.volume += Number(trx.amount) || 0;
  }
  return buckets.map(({ month, volume }) => ({ month, volume }));
}

/** Short axis label: £0, £250K, £1M. */
export function compactAmount(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  } catch {
    return new Intl.NumberFormat("en-GB", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }
}

/** "₦15,000,000.00" / "£20,000.00": always two decimals (volume breakdown). */
export function moneyExact(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${plainAmount(amount)}`;
  }
}

/** "2,090": the expense list shows the amount beside its currency's flag and name. */
export const plainAmount = (amount: number) =>
  new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(amount);
