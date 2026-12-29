import { useCallback, useEffect, useState } from "react";
import { fetchTransfers, TransferStatus } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { transferToTransaction } from "@/lib/data/transactions/transfers";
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
    /** the API's count for this status (null when it sends none) */
    total,
    transactions: transfers.map(transferToTransaction) as TransactionType[],
    pages,
    loading,
    error,
    revalidate: useCallback(() => setReload((n) => n + 1), []),
  };
}
