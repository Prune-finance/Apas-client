"use client";

import { useEffect, useState } from "react";
import { PrimaryBtn } from "@/ui/components/Buttons";
import { TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { simulateDeposit } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { canSimulateDeposit } from "@/lib/data/send-money/sandbox";
import type { Transfer } from "@/lib/data/send-money/types";
import useNotification from "@/lib/hooks/notification";
import styles from "@/components/send-money/styles/simulate.module.scss";

/**
 * localhost:3000 and apas.dev.prunepayments.net only (never production): records a test deposit with
 * POST /send-money/transfers/:id/simulate-deposit. Starts at the amount to pay;
 * less than that tests "Action required".
 */
export default function SimulateDeposit({
  transferId,
  amountDue,
  currency,
  onDone,
}: {
  transferId: string | null | undefined;
  amountDue: number | null;
  currency: string;
  onDone: (transfer: Transfer) => void;
}) {
  const { handleError, handleSuccess } = useNotification();
  const [amount, setAmount] = useState(amountDue != null ? amountDue.toFixed(2) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // read the address in the browser only, so the server and browser renders match
  const [allowed, setAllowed] = useState(false);
  useEffect(() => setAllowed(canSimulateDeposit()), []);

  if (!allowed || !transferId) return null;

  const run = async () => {
    const value = Number(amount.replace(/,/g, ""));
    if (!amount.trim() || !Number.isFinite(value) || value <= 0) {
      setError("Enter the amount to deposit");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const { message, transfer } = await simulateDeposit(transferId, value);
      if (transfer) onDone(transfer);
      handleSuccess("Deposit simulated", message || "Test deposit recorded");
    } catch (err) {
      handleError("Deposit not simulated", apiErrorMessage(err, "We couldn't simulate the deposit"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.box} aria-label="Simulate deposit (dev only)">
      <div className={styles.text}>
        <span className={styles.tag}>Dev only</span>
        <span className={styles.title}>Simulate deposit</span>
        <span className={styles.note}>
          Records a test deposit into the virtual account. Use less than the amount due to test a short payment.
        </span>
      </div>
      <div className={styles.controls}>
        <TextInputWithInsideLabel
          label={`Amount (${currency})`}
          value={amount}
          onChange={(e) => setAmount(e.currentTarget.value.replace(/[^\d.,]/g, ""))}
          error={error}
          inputMode="decimal"
          withAsterisk={false}
          className={styles.input}
        />
        <PrimaryBtn text="Simulate deposit" action={run} loading={busy} h={48} px={24} fw={500} />
      </div>
    </section>
  );
}
