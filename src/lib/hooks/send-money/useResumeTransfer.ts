import { useEffect, useRef, useState } from "react";
import { fetchTransfer } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import type { Transfer } from "@/lib/data/send-money/types";

/**
 * /send-money?transfer=<id>: GET /send-money/transfers/:id once, for the page
 * to fill the form with (a draft to edit, or one waiting for payment).
 */
export function useResumeTransfer(
  transferId: string | null,
  onLoaded: (transfer: Transfer) => void,
  onError: (message: string) => void,
) {
  const [loading, setLoading] = useState(!!transferId);
  const handlers = useRef({ onLoaded, onError });
  handlers.current = { onLoaded, onError };

  useEffect(() => {
    if (!transferId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchTransfer(transferId)
      .then((t) => !cancelled && handlers.current.onLoaded(t))
      .catch((err) => !cancelled && handlers.current.onError(apiErrorMessage(err, "Couldn't open the transfer")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [transferId]);

  return { loading };
}
