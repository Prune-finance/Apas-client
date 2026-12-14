import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { fetchTransactionTotal } from "@/lib/api/transactions";
import { COUNTED, Counted, STATUS_API } from "@/lib/data/transactions/status";

export type Counts = {
  all: number;
  thisMonth: number;
  needsAttention: number;
} & Record<Counted, number>;

/**
 * There's no stats endpoint yet, so each count is the list's meta.total for one
 * status (limit=1). Replace with one call when the backend has one.
 */
export function useTransactionCounts(
  params: { currencyCode?: string | null },
  reload: number,
) {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const base = {
      page: 1,
      limit: 1,
      ...(params.currencyCode ? { currencyCode: params.currencyCode } : {}),
    };
    const total = (extra: Record<string, string>) =>
      fetchTransactionTotal({ ...base, ...extra }).catch(() => 0);

    const statuses = [...COUNTED];
    Promise.all([
      total({}),
      total({
        date: dayjs().startOf("month").format("YYYY-MM-DD"),
        endDate: dayjs().format("YYYY-MM-DD"),
      }),
      ...statuses.map((s) => total({ status: STATUS_API[s] })),
    ]).then(([all, thisMonth, ...byStatus]) => {
      if (cancelled) return;
      const per = Object.fromEntries(
        statuses.map((s, i) => [s, byStatus[i]]),
      ) as Record<Counted, number>;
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
