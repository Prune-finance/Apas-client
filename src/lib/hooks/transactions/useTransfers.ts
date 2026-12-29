import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { fetchTransfers, TransferStatus } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { ATTENTION_STATUSES, PILL_STATUS, transferToTransaction } from "@/lib/data/transactions/transfers";
import type { Transfer } from "@/lib/data/send-money/types";
import type { TransactionType } from "@/lib/hooks/transactions.types";

/** One page of GET /send-money/transfers for the pill's status (none = all). */
export function useTransfers(params: { status?: TransferStatus; page: number; limit: number }) {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const { status, page, limit } = params;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchTransfers({ status, page, limit })
      .then((r) => {
        if (cancelled) return;
        setTransfers(r.transfers);
        setTotal(r.total);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setTransfers([]);
        setTotal(null);
        setError(apiErrorMessage(err, "We couldn't load your transactions."));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, page, limit, reload]);

  // no count from the API: one more page while this one is full
  const pages = total != null ? Math.max(1, Math.ceil(total / limit)) : page + (transfers.length >= limit ? 1 : 0);

  return {
    transfers,
    transactions: transfers.map(transferToTransaction) as TransactionType[],
    pages,
    loading,
    error,
    revalidate: useCallback(() => setReload((n) => n + 1), []),
  };
}

export type TransferCounts = {
  all: number;
  thisMonth: number;
  needsAttention: number;
} & Record<keyof typeof PILL_STATUS, number>;

const MONTH_SAMPLE = 100;

/**
 * The cards' and pills' numbers: each is the list's total for one status
 * (limit=1). "This month" counts the latest 100, as the list has no date filter.
 */
export function useTransferCounts(reload: number) {
  const [counts, setCounts] = useState<TransferCounts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const total = (status?: TransferStatus) =>
      fetchTransfers({ status, page: 1, limit: 1 })
        .then((r) => r.total ?? r.transfers.length)
        .catch(() => 0);
    const pills = Object.keys(PILL_STATUS) as (keyof typeof PILL_STATUS)[];
    const startOfMonth = dayjs().startOf("month");

    Promise.all([
      total(),
      fetchTransfers({ page: 1, limit: MONTH_SAMPLE })
        .then((r) => r.transfers.filter((t) => !dayjs(t.createdAt).isBefore(startOfMonth)).length)
        .catch(() => 0),
      Promise.all(pills.map((p) => total(PILL_STATUS[p]))),
      Promise.all(ATTENTION_STATUSES.map((s) => (s === "FAILED" ? Promise.resolve(-1) : total(s)))),
    ]).then(([all, thisMonth, perPill, attention]) => {
      if (cancelled) return;
      const per = Object.fromEntries(pills.map((p, i) => [p, perPill[i]])) as Record<keyof typeof PILL_STATUS, number>;
      // FAILED is already counted for its pill
      const needsAttention = attention.reduce((sum, n) => sum + (n < 0 ? per.FAILED : n), 0);
      setCounts({ all, thisMonth, needsAttention, ...per });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  return { counts, loading };
}
