// Admin "Customer Transfers": which actions a transfer's status allows, and
// the options the tab's filters offer. The server checks the same rules; this
// only keeps an action that can't apply off the screen.
import type { AdminTransfer, AdminTransferRow } from "@/lib/api/admin-send-money";

export type TransferAction = "markReceived" | "recheck" | "approve" | "retry" | "reject" | "refund";

export const ACTION_LABEL: Record<TransferAction, string> = {
  markReceived: "Mark as received",
  recheck: "Recheck payment",
  approve: "Approve payout",
  retry: "Retry payout",
  reject: "Reject transfer",
  refund: "Mark as refunded",
};

/** The customer still owes the money, or it arrived short: a payment can be recorded or looked for */
const PAYMENT_OPEN = ["AWAITING_PAYMENT", "PAYMENT_EXPIRED", "VERIFYING_DEPOSIT", "ACTION_REQUIRED"];
/** Paid (or partly) and not paid out yet: ops can still turn it down */
const REJECTABLE = ["VERIFYING_DEPOSIT", "ACTION_REQUIRED", "IN_REVIEW"];
/** Money came in but the transfer won't go ahead: it can be sent back */
const REFUNDABLE = ["FAILED", "CANCELLED", "ACTION_REQUIRED"];

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

type Any = AdminTransferRow | AdminTransfer;

/** Whether any money has been received for it */
export function moneyIn(t: Any) {
  const received = num((t as { amountReceived?: unknown }).amountReceived);
  const deposits = (t as AdminTransfer).deposits;
  return (!Number.isNaN(received) && received > 0) || (Array.isArray(deposits) && deposits.length > 0);
}

/** The latest payout attempt (only the details have them) */
export function lastPayout(t: Any) {
  const payouts = (t as AdminTransfer).payouts;
  if (!Array.isArray(payouts) || !payouts.length) return null;
  return [...payouts].sort((a, b) => (b.attempt ?? 0) - (a.attempt ?? 0))[0];
}

/**
 * The actions this transfer's status allows, in the order they're offered.
 * - Mark as received / Recheck payment: awaiting payment, expired, verifying, or short (action required)
 * - Approve payout: in review
 * - Retry payout: its latest payout failed (needs the details, so not in the table)
 * - Reject: verifying, action required, in review
 * - Mark as refunded: failed, cancelled or action required, with money received and no refund yet
 */
export function actionsFor(t: Any): TransferAction[] {
  const status = (t.status ?? "").toUpperCase();
  const out: TransferAction[] = [];
  if (status === "IN_REVIEW") out.push("approve");
  if (PAYMENT_OPEN.includes(status)) out.push("markReceived", "recheck");
  const payout = lastPayout(t);
  if (payout && payout.status.toUpperCase() === "FAILED" && ["PROCESSING", "FAILED"].includes(status)) out.push("retry");
  if (REJECTABLE.includes(status)) out.push("reject");
  if (REFUNDABLE.includes(status) && moneyIn(t) && !(t as AdminTransfer).refund) out.push("refund");
  return out;
}

/** Every transfer status, for the Filter panel */
export const ADMIN_TRANSFER_STATUSES = [
  "DRAFT",
  "AWAITING_PAYMENT",
  "PAYMENT_EXPIRED",
  "VERIFYING_DEPOSIT",
  "ACTION_REQUIRED",
  "IN_REVIEW",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
].map((value) => ({ value, label: value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ") }));

/** The currencies customers send from */
export const ADMIN_SOURCE_CURRENCIES = ["NGN", "GHS", "KES", "EUR", "GBP", "USD"];

export const ADMIN_STAGES = [
  { value: "LIVE", label: "Live" },
  { value: "TEST", label: "Test" },
];
