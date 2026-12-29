import type dayjs from "dayjs";

import type { PaymentState, StatusData, TimelineStep } from "@/components/send-money/PaymentStatus";
import type { ReviewData } from "@/components/send-money/ReviewAndPay";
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
  const order: PaymentState[] = ["verifying", "action_required", "received", "processing", "completed"];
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
    step(state === "processing" ? "Transaction processing" : "Transaction in review", 4, [2, 3]),
    step("Disbursement completed", 4, []),
  ];
}

/**
 * GET /send-money/transfers/:id's status as the Payment status screen's state:
 * VERIFYING_DEPOSIT → verifying, IN_REVIEW → received (money in), ACTION_REQUIRED
 * → action required (paid less than the total). null for anything else.
 */
export function paymentStateOf(status: string | null | undefined): PaymentState | null {
  const st = (status ?? "").toUpperCase();
  if (st === "VERIFYING_DEPOSIT") return "verifying";
  if (st === "IN_REVIEW") return "received";
  if (st === "ACTION_REQUIRED") return "action_required";
  if (/PROCESSING|DISBURSING/.test(st)) return "processing";
  if (/COMPLETED|DISBURSED|SUCCESS/.test(st)) return "completed";
  return null;
}

/**
 * What was paid in and what's left to pay, when the transfer says (the field
 * names weren't shared, so the likely ones are read). "1,000.00 NGN".
 */
export function depositOf(transfer: Transfer | null) {
  const t = (transfer ?? {}) as Record<string, unknown>;
  const va = (transfer?.virtualAccount ?? {}) as Record<string, unknown>;
  const first = (...keys: string[]) => {
    for (const k of keys) {
      const n = num(t[k] ?? va[k]);
      if (n != null) return n;
    }
    return null;
  };
  const currency = virtualAccountOf(transfer)?.currency ?? figuresOf(transfer)?.currency ?? "";
  const show = (n: number | null) =>
    n == null ? null : `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ${currency}`.trim();
  return {
    received: show(first("amountReceived", "receivedAmount", "amountPaid", "paidAmount")),
    balance: show(first("balance", "balanceDue", "amountOutstanding", "outstandingAmount", "shortfall")),
  };
}

/** Everything the Payment status screen shows, from the review data and the transfer. */
export function statusDataFor(
  r: ReviewData,
  o: {
    transfer: Transfer | null;
    evidence: File | null;
    evidenceAt: dayjs.Dayjs | null;
    state: PaymentState;
    submittedAt: dayjs.Dayjs | null;
    /** e.g. "EUR - IBAN" */
    method: string;
  }
): StatusData {
  const deposit = depositOf(o.transfer);
  const summary = (label: string) => r.summary.find((x) => x.label === label)?.value ?? "—";
  return {
    beneficiaryName: r.beneficiary.name,
    amountText: r.amountText,
    reference: o.transfer?.reference || null,
    depositBank: r.depositBank,
    amountReceived: deposit.received, // from the API once the deposit is matched
    evidence: o.evidence,
    evidenceUploadedAt: o.evidenceAt ? o.evidenceAt.format("HH:mm") : null,
    details: [
      { label: "Amount", value: summary("Total amount we’ll convert") },
      { label: "Fee", value: summary("Transaction fee") },
      { label: "Total debit", value: r.totalDebit },
      { label: "Beneficiary", value: r.beneficiary.name },
      { label: "Method", value: o.method },
      { label: "Estimated arrival", value: "—" },
    ],
    timeline: timelineFor(o.state, o.submittedAt),
    // ACTION_REQUIRED: less than the total was paid in
    rejection:
      o.state === "action_required"
        ? {
            title: "Pay the balance",
            message: "We received less than the total. Pay the balance into the same account to continue.",
            difference: deposit.balance,
          }
        : undefined,
  };
}
