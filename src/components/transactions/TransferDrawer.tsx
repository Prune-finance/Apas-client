"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { Drawer, Skeleton } from "@mantine/core";
import { IconCircleArrowDown, IconFileText } from "@tabler/icons-react";
import dayjs from "dayjs";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { TransactionReceipt } from "@/ui/components/TransactionReceipt";
import { fetchTransfer } from "@/lib/api/send-money";
import { apiErrorMessage } from "@/lib/api/errors";
import { useReceipt } from "@/lib/hooks/receipt";
import { useReceiptDownload } from "@/lib/hooks/receipt-download";
import { money, statusOf } from "@/lib/data/transactions/transactionRow";
import { transferToTransaction } from "@/lib/data/transactions/transfers";
import type { Transfer } from "@/lib/data/send-money/types";
import type { TransactionType } from "@/lib/hooks/transactions.types";
import pageStyles from "@/components/transactions/styles/page.module.scss";
import styles from "@/components/transactions/styles/transferDrawer.module.scss";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);
const regions = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const country = (code: unknown) => {
  const c = str(code);
  if (!c) return "";
  try {
    return regions?.of(c.toUpperCase()) ?? c;
  } catch {
    return c;
  }
};
const when = (at: unknown) => (str(at) && dayjs(str(at)).isValid() ? dayjs(str(at)).format("D MMM YYYY, h:mm A") : "");
const sizeOf = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

type Address = { line1?: string; line2?: string | null; city?: string; postalCode?: string; country?: string } | null | undefined;
const addressLine = (a: Address) =>
  a ? [a.line1, a.line2, a.city, a.postalCode, country(a.country)].map(str).filter(Boolean).join(", ") : "";

/** GET /send-money/transfers/:id when it opens; the list's row shows until then. */
function useTransferDetails(id: string | null) {
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setTransfer(null);
    setError(null);
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    fetchTransfer(id)
      .then((t) => !cancelled && setTransfer(t))
      .catch((err) => !cancelled && setError(apiErrorMessage(err, "We couldn't load this transaction.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  return { transfer, loading, error, retry: () => setAttempt((n) => n + 1) };
}

function Rows({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  const shown = rows.filter(([, v]) => v !== "" && v != null);
  if (!shown.length) return null;
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>{title}</h3>
      <dl className={styles.rows}>
        {shown.map(([k, v]) => (
          <div key={k} className={styles.row}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A send-money transfer's details (Transactions page), with its receipt. */
export function TransferDrawer({ row, opened, close }: { row: TransactionType | null; opened: boolean; close: () => void }) {
  const { transfer: fetched, loading, error, retry } = useTransferDetails(opened ? row?.id ?? null : null);
  const t = (fetched ?? (row as unknown as Transfer | null)) as (Transfer & Record<string, unknown>) | null;
  const asTransaction = fetched ? transferToTransaction(fetched) : row;

  const pdfRef = useRef<HTMLDivElement>(null);
  const { downloadReceipt, downloadingReceipt } = useReceiptDownload(pdfRef);
  const { details } = useReceipt({ selectedRequest: asTransaction, senderAccount: null });

  const view = asTransaction as unknown as Record<string, unknown> | null;
  const send = num(view?.sendAmount);
  const receive = num(view?.receiveAmount);
  const received = num(t?.amountReceived);
  const b = t?.beneficiary;
  const s = t?.sender;
  const status = statusOf(t?.status);
  const docs = (t?.documents ?? []) as Transfer["documents"];
  const timeline = (t?.timeline ?? []) as Transfer["timeline"];
  const loadingMore = loading && !fetched;
  const later = <Skeleton h={12} w={90} />;

  return (
    <Drawer
      opened={opened}
      onClose={close}
      position="right"
      size="min(480px, 100vw)"
      padding={0}
      title={<span className={styles.title}>Transaction details</span>}
      classNames={{ header: styles.header, body: styles.body }}
    >
      {t && (
        <>
          <div className={styles.scroll}>
            <div className={styles.hero}>
              <span className={styles.heroLabel}>Amount sent</span>
              <span className={styles.heroAmount}>
                {Number.isNaN(send) ? "—" : money(send, t.sourceCurrency)}
              </span>
              <span className={styles.heroSub}>
                {Number.isNaN(receive)
                  ? `To be paid in ${t.targetCurrency}`
                  : `Beneficiary gets ${money(receive, t.targetCurrency)}`}
              </span>
              <span className={pageStyles.status} data-tone={status.tone}>
                {status.label}
              </span>
            </div>

            {error && (
              <div className={styles.error} role="alert">
                <span>{error}</span>
                <SecondaryBtn text="Try again" fz={12} fw={600} action={retry} />
              </div>
            )}

            <Rows
              title="Beneficiary details"
              rows={[
                ["Account name", str(b?.accountName)],
                ["Type", b?.type ? (b.type === "COMPANY" ? "Business" : "Individual") : ""],
                ["IBAN", str(b?.iban)],
                ["Account number", str(b?.accountNumber)],
                ["Sort code", str(b?.sortCode)],
                ["Routing number", str(b?.routingNumber)],
                ["SWIFT/BIC", str(b?.swiftBic)],
                ["Bank", str(b?.bankName)],
                ["Bank address", str(b?.bankAddress)],
                ["Bank country", country(b?.bankCountry)],
                ["Address", loadingMore ? later : addressLine(b?.address)],
              ]}
            />

            <Rows
              title="Sender details"
              rows={[
                ["Name", str(s?.name)],
                ["Trading name", str(s?.tradingName)],
                ["Address", str(s?.address)],
                ["Country", country(s?.country)],
                ["Email", str(s?.email)],
                ["Phone", str(s?.phone)],
              ]}
            />

            <Rows
              title="Other details"
              rows={[
                ["Reference", str(t.reference)],
                ["Narration", str(t.narration)],
                ["Amount received", Number.isNaN(received) ? "" : money(received, t.sourceCurrency)],
                ["Deposit received", when(t.depositReceivedAt)],
                ["Created by", str(t.createdBy?.name)],
                ["Date & time", when(t.createdAt)],
                ["Cancelled", when(t.cancelledAt)],
              ]}
            />

            {docs.length > 0 && (
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Documents</h3>
                <ul className={styles.docs}>
                  {docs.map((d) => (
                    <li key={d.id} className={styles.doc}>
                      <IconFileText size={20} stroke={1.5} aria-hidden="true" />
                      <span className={styles.docText}>
                        <span className={styles.docName}>{d.fileName}</span>
                        <span className={styles.docMeta}>
                          {[d.kind, d.number, sizeOf(d.size)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {timeline.length > 0 && (
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Progress</h3>
                <ol className={styles.timeline}>
                  {timeline.map((step) => (
                    <li key={step.key} className={styles.step} data-state={step.status?.toLowerCase()}>
                      <span className={styles.dot} aria-hidden="true" />
                      <span className={styles.stepText}>
                        <span className={styles.stepLabel}>{step.label}</span>
                        {when(step.at) && <span className={styles.stepAt}>{when(step.at)}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {loadingMore && !timeline.length && <Skeleton h={120} mt={24} />}
          </div>

          <div className={styles.footer}>
            <PrimaryBtn
              icon={IconCircleArrowDown}
              text="Download receipt"
              fullWidth
              fw={600}
              action={downloadReceipt}
              loading={downloadingReceipt}
              disabled={downloadingReceipt || !asTransaction}
            />
          </div>

          {/* the receipt, off-screen, for the download */}
          <div className={styles.offscreen} aria-hidden="true">
            <TransactionReceipt
              amount={Number.isNaN(send) ? 0 : send}
              amountType="Amount Sent"
              details={details}
              receiptRef={pdfRef}
              currencyType={t.sourceCurrency}
            />
          </div>
        </>
      )}
    </Drawer>
  );
}
