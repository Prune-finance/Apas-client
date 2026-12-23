// SAMPLE DATA for the beneficiary page (Figma 16473:187596).
// There's no endpoint yet for a beneficiary's totals or payments, so the page
// shows these, with a note saying they're samples. When the endpoints exist:
// fetch them in the page instead and delete this file (and SAMPLE_PAYMENTS).
import dayjs from "dayjs";

/** true while the totals and payments on the beneficiary page are samples */
export const SAMPLE_PAYMENTS = true;

export type PaymentStatus = "COMPLETED" | "PENDING_APPROVAL" | "PROCESSING" | "FAILED";
export type PaymentAction = "RECEIPT" | "APPROVE" | "RETRY";

export type BeneficiaryPayment = {
  id: string;
  reference: string;
  createdAt: string;
  /** what the beneficiary gets */
  amount: string;
  currency: string;
  /** what was paid for it */
  sourceAmount: string;
  sourceCurrency: string;
  status: PaymentStatus;
  actions: PaymentAction[];
};

export type BeneficiaryTotals = {
  currency: string;
  sent: string;
  completedCount: number;
  inProgress: string;
  needsAttention: number;
};

/** A few payments to this beneficiary, in its currency, paid from GBP (or NGN for GBP). */
export function samplePayments(currency: string): BeneficiaryPayment[] {
  const to = currency || "USD";
  const from = to === "GBP" ? "NGN" : "GBP";
  const rows: [number, string, PaymentStatus, PaymentAction[]][] = [
    [1, "PRN-101014", "COMPLETED", ["RECEIPT"]],
    [3, "PRN-101013", "PENDING_APPROVAL", ["APPROVE"]],
    [6, "PRN-101012", "FAILED", ["RETRY"]],
    [12, "PRN-101011", "COMPLETED", ["RECEIPT"]],
    [24, "PRN-101010", "COMPLETED", ["RECEIPT"]],
    [40, "PRN-101009", "PENDING_APPROVAL", ["APPROVE"]],
    [75, "PRN-101008", "COMPLETED", ["RECEIPT"]],
  ];
  return rows.map(([daysAgo, reference, status, actions], i) => ({
    id: `sample-${i}`,
    reference,
    createdAt: dayjs().subtract(daysAgo, "day").hour(10).minute(0).toISOString(),
    amount: "5000.00",
    currency: to,
    sourceAmount: from === "NGN" ? "10250000.00" : "3950.00",
    sourceCurrency: from,
    status,
    actions,
  }));
}

export function sampleTotals(currency: string): BeneficiaryTotals {
  return { currency: currency || "USD", sent: "20000.00", completedCount: 4, inProgress: "10000.00", needsAttention: 2 };
}
