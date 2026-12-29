import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { fetchTransfers, TransferStatus } from "@/lib/api/send-money";

const PAGE = 100;

/** How many transfers have this status (none = all), and the first page of them. */
async function countOf(status?: TransferStatus) {
  const { transfers, total } = await fetchTransfers({ status, page: 1, limit: PAGE });
  // no count from the API: the page is the whole list only when it isn't full
  return { count: total ?? (transfers.length < PAGE ? transfers.length : null), transfers };
}

/**
 * The cards' and tabs' numbers: GET /send-money/transfers once per status, all
 * at once, when the page opens and again on Refresh (`reload`). A status that
 * fails to load stays unknown (null) and the others still show.
 */
export function useTransferCounts(statuses: TransferStatus[], reload: number) {
  const [counts, setCounts] = useState<Partial<Record<TransferStatus | "ALL", number | null>>>({});
  const [thisMonth, setThisMonth] = useState<number | null>(null);
  const key = statuses.join(",");

  useEffect(() => {
    let cancelled = false;
    const all = countOf().then((r) => {
      if (cancelled) return;
      setCounts((c) => ({ ...c, ALL: r.count }));
      // "This month" is only known when the whole list came back
      const start = dayjs().startOf("month");
      setThisMonth(r.count != null && r.transfers.length >= r.count ? r.transfers.filter((t) => !dayjs(t.createdAt).isBefore(start)).length : null);
    });
    const each = key.split(",").filter(Boolean).map((status) =>
      countOf(status as TransferStatus).then((r) => !cancelled && setCounts((c) => ({ ...c, [status]: r.count }))),
    );
    Promise.allSettled([all, ...each]);
    return () => {
      cancelled = true;
    };
  }, [key, reload]);

  return { counts, thisMonth };
}
