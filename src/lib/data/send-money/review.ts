import type dayjs from "dayjs";

import type { PaymentState, TimelineStep } from "@/components/send-money/PaymentStatus";
import { Transfer } from "./types";

/**
 * The account to pay into, from the submitted transfer (POST /submit or
 * /virtual-account): bankName, accountNumber, accountName, currency, amount
 * (what to pay: the amount plus fees), expiresAt.
 */
export function virtualAccountOf(transfer: Transfer | null) {
  const va = transfer?.virtualAccount as Record<string, unknown> | null | undefined;
  if (!va) return null;
  const s = (...keys: string[]) => {
    for (const k of keys) if (typeof va[k] === "string" && va[k]) return va[k] as string;
    return "";
  };
  return {
    accountNumber: s("accountNumber", "number"),
    accountName: s("accountName", "name"),
    reference: s("reference", "narration") || transfer?.reference || "",
    // when it stops taking payments (30 minutes after it was made)
    expiresAt: s("expiresAt") || null,
    bankName: s("bankName"),
    // pay exactly this: the amount plus fees, in the account's currency
    amount: num(va.amount),
    currency: s("currency") || null,
  };
}

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

/**
 * The figures the API locked at submit (transfer.figures): rate, fees and the
 * total debit, in the sending currency. Null when there are none yet.
 */
export function figuresOf(transfer: Transfer | null) {
  const f = transfer?.figures as Record<string, unknown> | null | undefined;
  if (!f) return null;
  const part = (k: string) => (f[k] ?? {}) as Record<string, unknown>;
  const transferFee = num(part("transferFee").amount) ?? 0;
  const bankFee = num(part("bankFee").amount) ?? 0;
  return {
    rate: typeof f.displayRate === "string" ? f.displayRate : null,
    currency: typeof f.currency === "string" ? f.currency : null,
    sendAmount: num(f.sendAmount),
    fee: transferFee + bankFee,
    feePercent: num(part("bankFee").percent),
    totalDebit: num(f.totalDebit),
  };
}

/** Steps shown in the Status card for each state (the API's timeline replaces this). */
export function timelineFor(state: PaymentState, submittedAt: dayjs.Dayjs | null): TimelineStep[] {
  const at = submittedAt ? submittedAt.format("hh:mm A - DD MMM, YYYY") : undefined;
  const order: PaymentState[] = ["verifying", "action_required", "processing", "completed"];
  const reached = order.indexOf(state);
  const step = (title: string, doneFrom: number, currentAt: number[], time?: string): TimelineStep => ({
    title,
    time: reached >= doneFrom ? time : undefined,
    state: reached >= doneFrom ? "done" : currentAt.includes(reached) ? "current" : "upcoming",
  });
  return [
    step("Transaction initiated", 0, [], at),
    step("Deposit submitted", 0, [], at),
    step("Confirming deposit", 2, [0, 1]),
    step(state === "processing" ? "Transaction processing" : "Transaction in review", 3, [2]),
    step("Disbursement completed", 3, []),
  ];
}
