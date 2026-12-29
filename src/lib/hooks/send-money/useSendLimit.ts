import { useCallback, useEffect, useState } from "react";
import { fetchLimits } from "@/lib/api/settings";
import type { LimitsSettings } from "@/lib/data/settings/types";

const num = (v: unknown) => (typeof v === "string" && v.trim() ? Number(v) : typeof v === "number" ? v : NaN);

/** "₦4,999,534" (the code after the number when there's no symbol) */
const amountText = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 2 }).format(value);
  } catch {
    return `${value.toLocaleString("en", { maximumFractionDigits: 2 })} ${currency}`;
  }
};

/**
 * The business's sending limits (GET /v2/settings/limits). They're in one
 * currency (e.g. NGN): when that's the "You send" currency, an amount over the
 * per-transfer limit, or over what's left today or this month, is refused.
 * If the limits can't be loaded nothing is blocked here; the API still checks.
 */
export function useSendLimit() {
  const [limits, setLimits] = useState<LimitsSettings | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchLimits()
      .then((l) => !cancelled && setLimits(l))
      .catch(() => {
        // no limits: the API checks them on submit
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  /** Why this amount can't be sent from this currency, or null */
  const limitError = (amount: number, currency: string | null): string | null => {
    if (!limits || !amount || !currency || currency.toUpperCase() !== limits.currency?.toUpperCase()) return null;
    const c = limits.currency;
    const perTransfer = num(limits.perTransfer);
    const today = num(limits.today?.left);
    const month = num(limits.month?.left);
    if (!Number.isNaN(perTransfer) && amount > perTransfer)
      return `You can send up to ${amountText(perTransfer, c)} per transfer`;
    if (!Number.isNaN(today) && amount > today)
      return today > 0
        ? `You can send ${amountText(today, c)} more today (daily limit ${amountText(num(limits.today.limit), c)})`
        : `You've reached today's limit of ${amountText(num(limits.today.limit), c)}. Try again tomorrow.`;
    if (!Number.isNaN(month) && amount > month)
      return month > 0
        ? `You can send ${amountText(month, c)} more this month`
        : `You've reached this month's limit of ${amountText(num(limits.month.limit), c)}`;
    return null;
  };

  return { limits, limitError, reload: useCallback(() => setAttempt((n) => n + 1), []) };
}
