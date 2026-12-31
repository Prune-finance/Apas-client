"use client";

import { useEffect, useRef, useState } from "react";
import ChooseBankModal from "@/components/send-money/ChooseBankModal";
import AuthorizeModal from "@/components/send-money/AuthorizeModal";
import { openPaymentAccount } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import useNotification from "@/lib/hooks/notification";
import type { CollectionBank, Transfer } from "@/lib/data/send-money/types";

/**
 * Authorising a saved transfer: Choose bank → Authorise Transaction (PIN) →
 * POST /send-money/transfers/:id/submit with the bank and the PIN, or
 * /virtual-account once the last account expired. Used by Send Money and by a
 * draft's details page.
 */
export default function AuthorizeTransfer({
  opened,
  onClose,
  transfer,
  currency,
  expired = false,
  onAuthorized,
}: {
  opened: boolean;
  onClose: () => void;
  transfer: Transfer | null;
  /** the currency sent: the banks it can be paid in with */
  currency: string;
  /** the last account expired unpaid ("Generate new virtual account") */
  expired?: boolean;
  /** the transfer as the API returns it (with its account to pay into), and the bank chosen */
  onAuthorized: (transfer: Transfer, bank: CollectionBank) => void;
}) {
  const { handleError } = useNotification();
  const [step, setStep] = useState<"bank" | "pin">("bank");
  const [bank, setBank] = useState<CollectionBank | null>(null);
  const [bankError, setBankError] = useState<string | null>(null);
  // a new key opens the PIN modal fresh (it shows the attempts left)
  const [pinTry, setPinTry] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  // each time it opens: Choose bank first, without the last message
  useEffect(() => {
    if (!opened) return;
    setStep("bank");
    setBankError(null);
  }, [opened]);

  const chooseBank = (chosen: CollectionBank) => {
    setBank(chosen);
    setStep("pin");
  };

  const authorize = async (pin: string) => {
    if (!transfer || !bank) {
      // shouldn't happen: both come before the PIN
      setStep("bank");
      return;
    }
    // one submit at a time: a second click before the button disables is ignored
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const isExpired = expired || transfer.status.toUpperCase() === "PAYMENT_EXPIRED";
      const updated = await openPaymentAccount(transfer.id, { collectionBankId: bank.id, pin }, { expired: isExpired });
      onAuthorized(updated, bank);
    } catch (err) {
      const message = apiErrorMessage(err, "Couldn't submit the transfer");
      if (/pin/i.test(message)) {
        // wrong or locked PIN: the PIN modal again, fresh
        handleError("Couldn't authorise the transfer", message);
        setPinTry((n) => n + 1);
      } else {
        // anything else: back to Choose bank, which shows the message
        setBankError(message);
        setStep("bank");
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      <ChooseBankModal
        opened={opened && step === "bank"}
        onClose={onClose}
        onContinue={chooseBank}
        currency={currency}
        transferId={transfer?.id}
        error={bankError}
      />
      <AuthorizeModal
        key={pinTry}
        opened={opened && step === "pin"}
        onClose={onClose}
        onAuthorize={authorize}
        loading={submitting}
      />
    </>
  );
}
