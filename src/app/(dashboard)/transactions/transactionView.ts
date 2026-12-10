// How the Transactions page (Figma 15791:300294) reads the API. It still uses the
// old account-transactions endpoints; when the new transaction endpoints land,
// change the paths, STATUS_API and toRow() here, and the page follows.
import { useEffect, useState } from "react";
import dayjs from "dayjs";
import createAxiosInstance from "@/lib/axios";
import { TransactionType } from "@/lib/hooks/transactions";

const api = createAxiosInstance("accounts");
export const LIST_ENDPOINT = "accounts/company/transactions/all";

// ─── Statuses ───

export type StatusKey =
  | "LOGGED"
  | "PENDING"
  | "PENDING_AUTHORISATION"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REJECTED"
  | "CANCELLED"
  | "RETURNED";

export type Tone = "accent" | "warning" | "info" | "success" | "danger" | "neutral" | "purple";

export const STATUS: Record<StatusKey, { label: string; tone: Tone }> = {
  LOGGED: { label: "Logged", tone: "accent" },
  PENDING: { label: "Pending", tone: "warning" },
  PENDING_AUTHORISATION: { label: "Pending authorisation", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  REJECTED: { label: "Rejected", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  RETURNED: { label: "Returned", tone: "purple" },
};

/** What the API calls each status (the old endpoint says CONFIRMED for completed) */
export const STATUS_API: Record<StatusKey, string> = {
  LOGGED: "LOGGED",
  PENDING: "PENDING",
  PENDING_AUTHORISATION: "PENDING_AUTHORISATION",
  PROCESSING: "PROCESSING",
  COMPLETED: "CONFIRMED",
  FAILED: "FAILED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
  RETURNED: "RETURNED",
};

/** The API's status back to ours ("CONFIRMED" → COMPLETED); unknown ones are shown as they come */
export function statusOf(raw: string | null | undefined): { key: StatusKey | null; label: string; tone: Tone } {
  const up = (raw ?? "").toUpperCase();
  const key =
    (Object.keys(STATUS_API) as StatusKey[]).find((k) => STATUS_API[k] === up) ??
    (up === "SUCCESSFUL" || up === "SUCCESS" ? "COMPLETED" : (STATUS as Record<string, unknown>)[up] ? (up as StatusKey) : null);
  if (key) return { key, ...STATUS[key] };
  const words = up.toLowerCase().replace(/_/g, " ");
  return { key: null, label: words ? words[0].toUpperCase() + words.slice(1) : "—", tone: "neutral" };
}

/** The status pills over the table, in order (Figma: All, Pending, Processing, Completed, Failed) */
export const STATUS_PILLS = ["PENDING", "PROCESSING", "COMPLETED", "FAILED"] as const;

/** Every status, for the Filter panel */
export const STATUS_FILTER_OPTIONS = (Object.keys(STATUS) as StatusKey[]).map((k) => ({
  value: k,
  label: STATUS[k].label,
}));

// ─── Rows ───

export type TransactionRow = {
  id: string;
  name: string;
  /** IBAN, account number or wallet */
  account: string;
  date: string;
  time: string;
  from: { amount: number; currency: string } | null;
  to: { amount: number; currency: string } | null;
  status: ReturnType<typeof statusOf>;
  raw: TransactionType;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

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
        [str(t.destinationFirstName), str(t.destinationLastName)].filter(Boolean).join(" ")) ||
    "—";
  const account =
    str(beneficiary?.iban) ||
    str(beneficiary?.accountNumber) ||
    (credit
      ? str(t.senderIban) || str(t.senderAccountNumber) || str(t.senderWalletId)
      : str(t.recipientIban) || str(t.beneficiaryAccountNumber) || str(t.beneficiaryWalletId));

  // send-money transfers: source → target; plain transactions: one amount
  const sourceCurrency = str(x.sourceCurrency);
  const targetCurrency = str(x.targetCurrency);
  const sourceAmount = num(x.sourceAmount ?? x.sendAmount);
  const targetAmount = num(x.targetAmount ?? x.receiveAmount);
  const single = { amount: num(t.amount) || 0, currency: str(t.currencyType) || str(t.currency) };

  const from = sourceCurrency && !Number.isNaN(sourceAmount) ? { amount: sourceAmount, currency: sourceCurrency } : single;
  const to = targetCurrency && !Number.isNaN(targetAmount) ? { amount: targetAmount, currency: targetCurrency } : null;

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

// ─── Counts for the cards and pills ───

/** The statuses counted: the pills, and Failed · Rejected · Returned for "Needs attention" */
const COUNTED = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "REJECTED", "RETURNED"] as const;
type Counted = (typeof COUNTED)[number];

export type Counts = {
  all: number;
  thisMonth: number;
  needsAttention: number;
} & Record<Counted, number>;

/**
 * There's no stats endpoint yet, so each count is the list's meta.total for one
 * status (limit=1). Replace with one call when the backend has one.
 */
export function useTransactionCounts(params: { currencyCode?: string | null }, reload: number) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const base = { page: 1, limit: 1, ...(params.currencyCode ? { currencyCode: params.currencyCode } : {}) };
    const total = (extra: Record<string, string>) =>
      api
        .get<{ meta?: { total?: number } }>(LIST_ENDPOINT, { params: { ...base, ...extra } })
        .then(({ data }) => data?.meta?.total ?? 0)
        .catch(() => 0);

    const statuses = [...COUNTED];
    Promise.all([
      total({}),
      total({ date: dayjs().startOf("month").format("YYYY-MM-DD"), endDate: dayjs().format("YYYY-MM-DD") }),
      ...statuses.map((s) => total({ status: STATUS_API[s] })),
    ]).then(([all, thisMonth, ...byStatus]) => {
      if (cancelled) return;
      const per = Object.fromEntries(statuses.map((s, i) => [s, byStatus[i]])) as Record<Counted, number>;
      setCounts({
        all,
        thisMonth,
        needsAttention: per.FAILED + per.REJECTED + per.RETURNED,
        ...per,
      });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [params.currencyCode, reload]);

  return { counts, loading };
}
