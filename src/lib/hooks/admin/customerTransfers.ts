import { useCallback, useEffect, useState } from "react";
import {
  AdminTransfer,
  AdminTransferListParams,
  AdminTransferRow,
  fetchAdminTransfer,
  fetchAdminTransfers,
} from "@/lib/api/admin-send-money";
import { apiErrorMessage } from "@/lib/api/errors";

/** One page of GET /admin/send-money/transfers with the tab's filters */
export function useAdminTransfers(params: AdminTransferListParams) {
  const [transfers, setTransfers] = useState<AdminTransferRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const { status, sourceCurrency, stage, reference, page, limit } = params;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchAdminTransfers({ status, sourceCurrency, stage, reference, page, limit })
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
        setError(apiErrorMessage(err, "We couldn't load the customer transfers."));
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [status, sourceCurrency, stage, reference, page, limit, reload]);

  // no count from the API: one more page while this one is full
  const pages = total != null ? Math.max(1, Math.ceil(total / limit)) : page + (transfers.length >= limit ? 1 : 0);

  return {
    transfers,
    total,
    pages,
    loading,
    error,
    revalidate: useCallback(() => setReload((n) => n + 1), []),
  };
}

/** GET /admin/send-money/transfers/:id while `id` is set; `setTransfer` takes an action's answer */
export function useAdminTransfer(id: string | null) {
  const [transfer, setTransfer] = useState<AdminTransfer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setTransfer(null);
    setError(null);
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    fetchAdminTransfer(id)
      .then((t) => !cancelled && setTransfer(t))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "We couldn't load this transfer.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, reload]);

  return { transfer, setTransfer, loading, error, retry: useCallback(() => setReload((n) => n + 1), []) };
}
