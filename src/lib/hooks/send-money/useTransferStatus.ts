import { useEffect, useRef } from "react";

import type { PaymentState } from "@/components/send-money/PaymentStatus";
import { fetchTransfer } from "@/lib/api/send-money";
import { paymentStateOf } from "@/lib/data/send-money/review";
import type { Transfer } from "@/lib/data/send-money/types";

/** How often the Payment status screen asks for the transfer. */
export const STATUS_POLL_MS = 20_000;

/**
 * While the Payment status screen is open: GET /send-money/transfers/:id now
 * and every 20s, handing each answer (and its screen state) to onUpdate.
 * - VERIFYING_DEPOSIT: keep checking.
 * - IN_REVIEW (money received) or later: stop.
 * - ACTION_REQUIRED (paid less than the total): keep checking, for the balance.
 * On local and dev a deposit is simulated with the "Simulate deposit" button.
 */
export function useTransferStatus(
  transferId: string | null | undefined,
  onUpdate: (transfer: Transfer, state: PaymentState | null) => void
) {
  const update = useRef(onUpdate);
  update.current = onUpdate;

  useEffect(() => {
    if (!transferId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async (): Promise<void> => {
      try {
        const transfer = await fetchTransfer(transferId);
        if (stopped) return;
        const state = paymentStateOf(transfer.status);
        update.current(transfer, state);
        // money in (or further along): nothing left to wait for
        if (state === "received" || state === "processing" || state === "completed") return;
      } catch {
        // a failed check: try again at the next one
      }
      if (!stopped) timer = setTimeout(check, STATUS_POLL_MS);
    };

    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [transferId]);
}
