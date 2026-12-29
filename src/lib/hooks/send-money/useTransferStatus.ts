import { useEffect, useRef } from "react";

import type { PaymentState } from "@/components/send-money/PaymentStatus";
import { fetchTransfer, simulateDeposit } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { canSimulateDeposit } from "@/lib/data/send-money/sandbox";
import { paymentStateOf } from "@/lib/data/send-money/review";
import type { Transfer } from "@/lib/data/send-money/types";

/** How often the Payment status screen asks for the transfer. */
export const STATUS_POLL_MS = 15_000;

/** The check after which a deposit is simulated, where that's allowed. */
const SIMULATE_AFTER = 2;

/**
 * While the Payment status screen is open: GET /send-money/transfers/:id now
 * and every 15s, handing each answer (and its screen state) to onUpdate.
 * - VERIFYING_DEPOSIT: keep checking.
 * - IN_REVIEW (money received) or later: stop.
 * - ACTION_REQUIRED (paid less than the total): keep checking, for the balance.
 * No real money moves on dev, so after the 2nd check that's still verifying,
 * POST /simulate-deposit once and check again straight away: on the dev API
 * only, never on production.
 */
export function useTransferStatus(
  transferId: string | null | undefined,
  onUpdate: (transfer: Transfer, state: PaymentState | null) => void,
  onSimulateError: (message: string) => void
) {
  const update = useRef(onUpdate);
  update.current = onUpdate;
  const simulateError = useRef(onSimulateError);
  simulateError.current = onSimulateError;

  useEffect(() => {
    if (!transferId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let checks = 0;
    let simulated = false;

    const check = async (): Promise<void> => {
      try {
        const transfer = await fetchTransfer(transferId);
        if (stopped) return;
        checks += 1;
        const state = paymentStateOf(transfer.status);
        update.current(transfer, state);
        // money in (or further along): nothing left to wait for
        if (state === "received" || state === "processing" || state === "completed") return;
        if (state === "verifying" && checks >= SIMULATE_AFTER && !simulated && canSimulateDeposit()) {
          simulated = true;
          try {
            await simulateDeposit(transferId);
          } catch (err) {
            // e.g. no open account: the 30 minutes have passed
            if (!stopped)
              simulateError.current(apiErrorMessage(err, "We couldn't simulate the deposit"));
          }
          if (!stopped) return check();
        }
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
