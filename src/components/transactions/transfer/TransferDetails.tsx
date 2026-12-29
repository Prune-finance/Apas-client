"use client";

// Figma: Transaction details (15791:300513)

import { FINAL_STATUSES } from "@/lib/hooks/send-money/useTransferStatus";
import { useRef, useState } from "react";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { TransactionReceipt } from "@/ui/components/TransactionReceipt";
import { Timeline } from "@/components/send-money/PaymentStatus";
import { saveBeneficiary } from "@/lib/api/beneficiaries";
import { apiErrorMessage } from "@/lib/api/errors";
import useNotification from "@/lib/hooks/notification";
import { useReceipt } from "@/lib/hooks/receipt";
import { useReceiptDownload } from "@/lib/hooks/receipt-download";
import { statusOf } from "@/lib/data/transactions/transactionRow";
import { transferToTransaction } from "@/lib/data/transactions/transfers";
import {
  amountsOf,
  beneficiaryOf,
  beneficiaryRequestOf,
  Field,
  money2,
  partiesOf,
  repeatLink,
  summaryOf,
  timelineOf,
} from "@/lib/data/transactions/transferDetails";
import type { Transfer } from "@/lib/data/send-money/types";
import pageStyles from "@/components/transactions/styles/page.module.scss";
import styles from "@/components/transactions/styles/transfer.module.scss";

// a word too long to wrap nicely (an IBAN, an ID): on phones its field gets the whole row
const unbreakable = (value: string) => value.split(/\s+/).some((w) => w.length > 16);

/** Label over value. Empty fields are left out, unless `empty` is given ("—" for what hasn't happened yet). */
function Fields({ fields, columns = 3, empty }: { fields: Field[]; columns?: 1 | 3; empty?: string }) {
  const shown = empty ? fields : fields.filter((f) => f.value);
  return (
    <dl className={styles.fields} data-columns={columns}>
      {shown.map((f) => (
        <div key={f.label} className={styles.field} data-wide={f.wide || undefined} data-long={unbreakable(f.value) || undefined}>
          <dt>{f.label}</dt>
          <dd data-empty={!f.value || undefined}>{f.value || empty}</dd>
        </div>
      ))}
    </dl>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.card}>
      <header className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

export default function TransferDetails({ transfer, onUpdate }: { transfer: Transfer; onUpdate: (t: Transfer) => void }) {
  const { handleError, handleSuccess } = useNotification();
  const status = statusOf(transfer.status);
  const finished = FINAL_STATUSES.includes(transfer.status.toUpperCase());
  // a party card shows only when something in it was given
  const parties = partiesOf(transfer).filter((p) => p.fields.some((f) => f.value));
  const amounts = amountsOf(transfer);
  const name = transfer.beneficiary?.accountName || "the beneficiary";
  const done = transfer.status.toUpperCase() === "COMPLETED";

  // Download receipt: the shared receipt, drawn off-screen and saved as a PDF
  const asTransaction = transferToTransaction(transfer);
  const pdfRef = useRef<HTMLDivElement>(null);
  const { downloadReceipt, downloadingReceipt } = useReceiptDownload(pdfRef);
  const { details } = useReceipt({ selectedRequest: asTransaction, senderAccount: null });

  // Share: the phone's share sheet, else the link is copied
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Payment ${transfer.reference}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      handleSuccess("Link copied", "Anyone in your team can open this transaction with it.");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") handleError("Couldn't share", "Copy the address from your browser instead.");
    }
  };

  // Save Beneficiary: POST /beneficiaries with this payment's details
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const id = await saveBeneficiary(beneficiaryRequestOf(transfer));
      onUpdate({ ...transfer, beneficiary: { ...transfer.beneficiary, savedBeneficiaryId: id } });
      handleSuccess("Beneficiary saved", `${name} is now in your beneficiaries.`);
    } catch (err) {
      handleError("Couldn't save the beneficiary", apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroRow}>
          <div className={styles.heroText}>
            <span className={styles.heroLabel}>Amount sent</span>
            <span className={styles.heroAmount}>
              {Number.isNaN(amounts.send) ? "—" : money2(amounts.send, transfer.sourceCurrency)}
            </span>
          </div>
          <span className={styles.heroStatus} data-tone={status.tone}>
            {status.label}
          </span>
        </div>
        <div className={styles.heroFoot}>
          <span>{done ? `Delivered to ${name}` : `To ${name}`}</span>
          <span className={styles.heroRef}>Ref {transfer.reference}</span>
        </div>
      </section>

      {/* Actions: receipt, repeat and share only once the transfer has finished */}
      {finished && (
        <div className={styles.actions}>
          <PrimaryBtn
            text="Download receipt"
            action={downloadReceipt}
            loading={downloadingReceipt}
            fw={500}
            h={46}
            px={32}
            c="#344054"
          />
          <SecondaryBtn text="Repeat" link={repeatLink(transfer)} variant="filled" color="#f2f4f7" fw={500} h={48} px={32} className={styles.mutedBtn} />
          <SecondaryBtn text="Share" action={share} variant="filled" color="#f2f4f7" fw={500} h={48} px={32} className={`${styles.mutedBtn} ${styles.shareBtn}`} />
        </div>
      )}

      <div className={styles.grid}>
        <div className={styles.main}>
          <Card title="Payment summary">
            <Fields fields={summaryOf(transfer)} empty="—" />
          </Card>

          <Card
            title="Beneficiary"
            action={
              !transfer.beneficiary?.savedBeneficiaryId && (
                <button type="button" className={styles.linkBtn} onClick={save} disabled={saving}>
                  {saving ? "Saving…" : "Save Beneficiary"}
                </button>
              )
            }
          >
            <Fields fields={beneficiaryOf(transfer)} />
          </Card>

          {parties.length > 0 && <div className={styles.parties} style={{ "--parties": parties.length } as React.CSSProperties}>
            {parties.map((p) => (
              <Card key={p.title} title={p.title}>
                {/* alone, the card is full width: its fields go across like the Beneficiary's */}
                <Fields fields={p.fields} columns={parties.length === 1 ? 3 : 1} />
              </Card>
            ))}
          </div>}
        </div>

        <aside className={`${styles.card} ${styles.statusCard}`}>
          <header className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Status</h2>
            <span className={pageStyles.status} data-tone={status.tone}>
              {status.label}
            </span>
          </header>
          <Timeline steps={timelineOf(transfer)} />
        </aside>
      </div>

      {/* the receipt, off-screen, for the download */}
      <div className={styles.offscreen} aria-hidden="true">
        <TransactionReceipt
          amount={Number.isNaN(amounts.send) ? 0 : amounts.send}
          amountType="Amount Sent"
          details={details}
          receiptRef={pdfRef}
          currencyType={transfer.sourceCurrency}
        />
      </div>
    </>
  );
}
