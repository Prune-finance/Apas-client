"use client";

import { useRouter } from "next/navigation";
import { PrimaryBtn } from "@/ui/components/Buttons";
import { Icon } from "@/components/send-money/Icon";
import { openEvidencePicker, PaymentState } from "@/components/send-money/PaymentStatus";
import { ChecklistItem, MobileFooter } from "@/components/send-money/MobileChrome";
import styles from "@/components/send-money/styles/styles.module.scss";

/** Send Money's footer for each step, on desktop and on phones. */
export default function SendMoneyFooter({
  active,
  paymentState,
  checklist,
  saving,
  /** the "to" currency can't be paid out: nothing can be saved */
  blocked,
  onSaveForLater,
  onContinue,
  proofReady,
  accountExpired,
  onSubmitPayment,
  onStartOver,
}: {
  active: number;
  paymentState: PaymentState;
  checklist: ChecklistItem[];
  saving: boolean;
  blocked: boolean;
  onSaveForLater: () => void;
  onContinue: () => void;
  /** proof of payment attached and uploaded */
  proofReady: boolean;
  accountExpired: boolean;
  onSubmitPayment: () => void;
  onStartOver: () => void;
}) {
  const router = useRouter();
  const canSubmit = proofReady && !accountExpired;

  return (
    <>
      {active === 2 ? (
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {/* The receipt comes from the API once the payment completes */}
            <button type="button" className={styles.greyPill} disabled={paymentState !== "completed"}>
              <Icon name="download" />
              Download receipt
            </button>
            <button type="button" className={styles.greyPill} onClick={() => router.push("/transactions")}>
              View transaction details
            </button>
          </div>
          {paymentState === "action_required" ? (
            <PrimaryBtn text="Re-upload evidence" h={40} miw={201} fz={16} fw={500} action={openEvidencePicker} />
          ) : (
            <PrimaryBtn text="Send another payment" h={40} miw={201} fz={16} fw={500} action={onStartOver} />
          )}
        </div>
      ) : (
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            <button type="button" className={`${styles.pillBtn} ${styles.cancelBtn}`} onClick={() => router.back()}>
              Cancel
            </button>
            {/* POST /send-money/transfers saves it as a draft (PATCH once there is one) */}
            <button
              type="button"
              className={`${styles.pillBtn} ${styles.laterBtn}`}
              onClick={onSaveForLater}
              disabled={saving || active !== 0 || blocked}
            >
              {saving ? "Saving…" : "Save and continue later"}
            </button>
          </div>
          {active === 1 ? (
            // enabled once proof of payment is attached and the one-time account hasn't expired
            <PrimaryBtn
              text="Submit payment"
              h={40}
              miw={159}
              fz={16}
              fw={500}
              disabled={!canSubmit}
              action={onSubmitPayment}
            />
          ) : (
            <PrimaryBtn
              text="Continue"
              h={40}
              w={126}
              fz={16}
              fw={500}
              action={onContinue}
              disabled={blocked}
              loading={saving}
            />
          )}
        </div>
      )}

      {active === 0 ? (
        <MobileFooter
          items={checklist}
          label="Review transfer"
          onClick={onContinue}
          ready={checklist.every((c) => c.state === "done")}
          loading={saving}
          disabled={blocked}
        />
      ) : active === 1 ? (
        <MobileFooter
          items={[{ label: "Proof of payment", state: proofReady ? "done" : "todo" }]}
          label="Submit for verification"
          onClick={onSubmitPayment}
          disabled={!canSubmit}
        />
      ) : (
        <MobileFooter
          label={paymentState === "action_required" ? "Re-upload evidence" : "Send another payment"}
          onClick={paymentState === "action_required" ? openEvidencePicker : onStartOver}
        />
      )}
    </>
  );
}
