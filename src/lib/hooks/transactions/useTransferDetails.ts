import { useCallback, useEffect, useState } from "react";
import { fetchTransfer } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import type { Transfer } from "@/lib/data/send-money/types";

/** GET /send-money/transfers/:id for the transaction details page. */
export function useTransferDetails(id: string | null) {
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTransfer(id)
      .then((t) => !cancelled && setTransfer(t))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "We couldn't load this transaction.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  return { transfer, setTransfer, loading, error, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
