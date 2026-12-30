import { useEffect, useState } from "react";
import { fetchTransferSummary, TransferSummary } from "@/lib/api/send-money";

/**
 * The Transactions page's card and tab numbers: GET /send-money/transfers/summary,
 * when the page opens and again on Refresh (`reload`). Null until it loads, and
 * if it fails (the page shows 0s).
 */
export function useTransferSummary(reload: number) {
  const [summary, setSummary] = useState<TransferSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTransferSummary()
      .then((s) => !cancelled && setSummary(s))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [reload]);

  return summary;
}
