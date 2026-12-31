// Admin: customers' send-money transfers (/admin/send-money/transfers, v2 on
// the accounts service, the admin's own token). The actions move money or
// change a transfer's state, so each POST carries an Idempotency-Key.
import { sendMoneyApi } from "./clients";
import { postIdempotent } from "./idempotency";
import type { Transfer } from "@/lib/data/send-money/types";

/** One row of GET /admin/send-money/transfers */
export interface AdminTransferRow {
  id: string;
  reference: string;
  status: string;
  stage: string | null;
  company: { id: string; name: string } | null;
  sourceCurrency: string;
  targetCurrency: string;
  totalDebit: string | null;
  amountReceived: string | null;
  receiveAmount: string | null;
  beneficiaryName: string | null;
  collectionBank: string | null;
  accountType: string | null;
  proofOfPaymentCount: number | null;
  paymentConfirmedAt: string | null;
  depositReceivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDeposit {
  id: string;
  amount: string;
  currency: string;
  senderName: string | null;
  senderAccountNumber: string | null;
  senderBank: string | null;
  late: boolean;
  receivedAt: string | null;
  recordedBy: { id: string; name: string } | null;
  note: string | null;
}

export interface AdminPayout {
  id: string;
  attempt: number;
  reference: string;
  amount: string;
  currency: string;
  status: string;
  simulated: boolean;
  failureReason: string | null;
  approvedBy: { id: string; name: string } | null;
  note: string | null;
  createdAt: string;
  settledAt: string | null;
}

export interface AdminTransferEvent {
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorType: string | null;
  actorName: string | null;
  data: Record<string, unknown> | null;
  at: string;
}

/** GET /admin/send-money/transfers/:id: the customer's transfer, plus what ops need */
export type AdminTransfer = Transfer & {
  stage?: string | null;
  company?: { id: string; name: string } | null;
  submittedBy?: { id: string; name: string } | null;
  submittedAt?: string | null;
  completedAt?: string | null;
  failedAt?: string | null;
  amountReceived?: string | null;
  depositReceivedAt?: string | null;
  deposits?: AdminDeposit[];
  payouts?: AdminPayout[];
  events?: AdminTransferEvent[];
  refund?: { amount: string; currency: string; reference: string | null; refundedAt: string | null } | null;
};

export type AdminTransferListParams = {
  status?: string;
  sourceCurrency?: string;
  /** LIVE or TEST */
  stage?: string;
  /** a PRN reference, or part of one */
  reference?: string;
  page: number;
  limit: number;
};

const BASE = "/admin/send-money/transfers";
const toCount = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

/** GET /admin/send-money/transfers?status=&sourceCurrency=&stage=&reference=&page=&limit= (empty filters left off) */
export async function fetchAdminTransfers(params: AdminTransferListParams) {
  const query = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
  const { data } = await sendMoneyApi.get<{ data: AdminTransferRow[]; meta?: Record<string, unknown> }>(BASE, { params: query });
  const total = toCount(data?.meta?.total);
  return { transfers: Array.isArray(data?.data) ? data.data : [], total: Number.isNaN(total) ? null : total };
}

/** GET /admin/send-money/transfers/:id */
export async function fetchAdminTransfer(id: string) {
  const { data } = await sendMoneyApi.get<{ data: AdminTransfer }>(`${BASE}/${encodeURIComponent(id)}`);
  return data.data;
}

/** GET …/documents/:documentId/view: a link to the file, good for a few minutes */
export async function viewAdminTransferDocument(transferId: string, documentId: string) {
  const { data } = await sendMoneyApi.get<{ data: { url: string; fileName?: string; expiresInSeconds?: number } }>(
    `${BASE}/${encodeURIComponent(transferId)}/documents/${encodeURIComponent(documentId)}/view`,
  );
  return data.data;
}

/** Each action answers with its message and the transfer as it is now */
async function act(id: string, action: string, body?: unknown) {
  const { data } = await postIdempotent<{ message?: string; data: AdminTransfer }>(
    sendMoneyApi,
    `${BASE}/${encodeURIComponent(id)}/${action}`,
    body ?? {},
  );
  return { message: data?.message ?? "", transfer: data?.data };
}

export type MarkReceivedBody = {
  amount: string;
  receivedAt: string;
  senderName?: string;
  senderBank?: string;
  note?: string;
};
export type MarkRefundedBody = { amount: string; reference?: string; refundedAt: string; note?: string };

/** The money was seen on the collection account's statement */
export const markTransferReceived = (id: string, body: MarkReceivedBody) => act(id, "mark-received", body);
/** Ask the collection provider again for payments into the account */
export const recheckTransferPayment = (id: string) => act(id, "recheck-payment");
export const approveTransferPayout = (id: string, note?: string) => act(id, "approve-payout", note ? { note } : {});
/** Send a failed payout again */
export const retryTransferPayout = (id: string, note?: string) => act(id, "retry-payout", note ? { note } : {});
export const rejectTransfer = (id: string, reason: string) => act(id, "reject", { reason });
/** The money was sent back to the customer */
export const markTransferRefunded = (id: string, body: MarkRefundedBody) => act(id, "mark-refunded", body);
