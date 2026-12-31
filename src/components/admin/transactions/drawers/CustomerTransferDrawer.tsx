"use client";

import { useState } from "react";
import { Drawer, Loader, ScrollArea, Skeleton } from "@mantine/core";
import { IconExternalLink, IconFileText } from "@tabler/icons-react";
import { closeButtonProps } from "@/components/admin/businesses/id/tabs/utils";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { Timeline } from "@/components/send-money/PaymentStatus";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { AdminTransfer, viewAdminTransferDocument } from "@/lib/api/admin-send-money";
import { ACTION_LABEL, actionsFor, TransferAction } from "@/lib/data/admin/customerTransfers";
import { statusOf } from "@/lib/data/transactions/transactionRow";
import {
  amountsOf,
  beneficiaryOf,
  Field,
  money2,
  partiesOf,
  stamp,
  summaryOf,
  timelineOf,
} from "@/lib/data/transactions/transferDetails";
import pageStyles from "@/components/transactions/styles/page.module.scss";
import heroStyles from "@/components/transactions/styles/transfer.module.scss";
import styles from "@/components/admin/transactions/styles/customerTransfers.module.scss";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const words = (v: unknown) => str(v).toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const moneyOr = (amount: unknown, currency: string) => {
  const n = num(amount);
  return Number.isNaN(n) ? "" : money2(n, currency);
};

/** Label over value, two across; empty ones left out */
function Fields({ fields }: { fields: Field[] }) {
  const shown = fields.filter((f) => f.value);
  if (!shown.length) return <p className={styles.none}>Nothing yet</p>;
  return (
    <dl className={styles.fields}>
      {shown.map((f) => (
        <div key={f.label} className={styles.field} data-wide={f.wide || undefined}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <header className={styles.sectionHead}>
        <h3>{title}</h3>
        {aside}
      </header>
      {children}
    </section>
  );
}

type Doc = { id: string; fileName?: string; kind?: string | null; number?: string | null; purpose?: string; uploadedAt?: string };

/**
 * One customer transfer for ops (GET /admin/send-money/transfers/:id): what
 * the customer sees, plus the company, the collection account, deposits,
 * payouts, refund, documents and the activity log. The buttons are the
 * actions its status allows.
 */
export default function CustomerTransferDrawer({
  opened,
  onClose,
  transfer,
  loading,
  error,
  retry,
  onAction,
}: {
  opened: boolean;
  onClose: () => void;
  transfer: AdminTransfer | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
  onAction: (action: TransferAction) => void;
}) {
  const { handleError } = useNotification();
  const [opening, setOpening] = useState<string | null>(null);

  // the file's link lasts a few minutes: asked for on each click, opened in a new tab
  const viewDocument = async (doc: Doc) => {
    if (!transfer) return;
    // opened before the call so the browser doesn't block it as a pop-up
    const tab = window.open("", "_blank");
    setOpening(doc.id);
    try {
      const { url } = await viewAdminTransferDocument(transfer.id, doc.id);
      if (tab) tab.location.href = url;
      else window.open(url, "_blank", "noopener");
    } catch (err) {
      tab?.close();
      handleError("Couldn't open the document", apiErrorMessage(err));
    } finally {
      setOpening(null);
    }
  };

  const body = () => {
    if (!transfer) {
      if (loading)
        return (
          <div className={styles.drawerBody}>
            <Skeleton h={120} radius={16} />
            <Skeleton h={48} w={320} radius={9999} mt={24} />
            <Skeleton h={360} radius={16} mt={24} />
          </div>
        );
      return (
        <div className={styles.drawerState} role="alert">
          <span>{error ?? "We couldn't find this transfer."}</span>
          <SecondaryBtn text="Try again" action={retry} fz={12} fw={600} />
        </div>
      );
    }

    const t = transfer;
    const status = statusOf(t.status);
    const amounts = amountsOf(t);
    const actions = actionsFor(t);
    const va = obj(t.virtualAccount);
    const bank = obj(t.collectionBank);
    const parties = partiesOf(t).filter((p) => p.fields.some((f) => f.value));
    const docs = [
      ...(t.documents ?? []).map((d) => ({ ...d, group: "Supporting documents" })),
      ...((t.proofOfPayment ?? []) as Doc[]).filter((d) => d?.id).map((d) => ({ ...d, group: "Proof of payment" })),
    ];
    const summary = summaryOf(t).map((f) => (f.label === "You sent" ? { ...f, label: "Customer sends" } : f));

    return (
      <div className={styles.drawerBody}>
        {/* Hero */}
        <section className={`${heroStyles.hero} ${styles.hero}`}>
          <div className={heroStyles.heroRow}>
            <div className={heroStyles.heroText}>
              <span className={heroStyles.heroLabel}>Amount sent</span>
              <span className={heroStyles.heroAmount}>
                {Number.isNaN(amounts.send) ? "—" : money2(amounts.send, t.sourceCurrency)}
              </span>
            </div>
            <span className={heroStyles.heroStatus} data-tone={status.tone}>
              {status.label}
            </span>
          </div>
          <div className={heroStyles.heroFoot}>
            <span>
              {t.company?.name || t.sender?.name || "Customer"} → {t.beneficiary?.accountName || "beneficiary"}
            </span>
            <span className={heroStyles.heroRef}>
              {t.stage && <span className={styles.heroStage}>{t.stage.toUpperCase() === "LIVE" ? "Live" : "Test"}</span>}
              Ref {t.reference}
            </span>
          </div>
        </section>

        {/* Only the actions this status allows */}
        {actions.length > 0 && (
          <div className={styles.drawerActions}>
            {actions.map((a, i) =>
              i === 0 && a !== "reject" ? (
                <PrimaryBtn key={a} text={ACTION_LABEL[a]} action={() => onAction(a)} fw={600} h={44} px={24} />
              ) : (
                <SecondaryBtn
                  key={a}
                  text={ACTION_LABEL[a]}
                  action={() => onAction(a)}
                  fw={600}
                  h={44}
                  px={24}
                  className={a === "reject" ? styles.dangerBtn : undefined}
                />
              ),
            )}
          </div>
        )}

        <Section title="Payment summary">
          <Fields fields={summary} />
        </Section>

        <Section title="Customer">
          <Fields
            fields={[
              { label: "Company", value: str(t.company?.name) },
              { label: "Submitted by", value: str(t.submittedBy?.name) || str(t.createdBy?.name) },
              { label: "Submitted", value: stamp(t.submittedAt) },
              { label: "Created", value: stamp(t.createdAt) },
            ]}
          />
        </Section>

        <Section title="Collection">
          <Fields
            fields={[
              { label: "Collection bank", value: str(bank.name) || str(va.bankName) },
              { label: "Account number", value: str(va.accountNumber) },
              { label: "Account name", value: str(va.accountName) },
              { label: "Account type", value: words(va.type) },
              { label: "Amount due", value: moneyOr(va.amount, str(va.currency) || t.sourceCurrency) },
              { label: "Account status", value: words(va.status) },
              { label: "Expires", value: stamp(va.expiresAt) },
              { label: "Payment reference", value: str(va.paymentReference) },
              { label: "Amount received", value: moneyOr(t.amountReceived, t.sourceCurrency) },
              { label: "Deposit received", value: stamp(t.depositReceivedAt) },
              { label: "Customer confirmed payment", value: stamp(t.paymentConfirmedAt) },
            ]}
          />
        </Section>

        {(t.deposits?.length ?? 0) > 0 && (
          <Section title="Deposits">
            <ul className={styles.list}>
              {t.deposits!.map((d) => (
                <li key={d.id} className={styles.item}>
                  <div className={styles.itemHead}>
                    <strong>{moneyOr(d.amount, d.currency)}</strong>
                    {d.late && <span className={styles.flag}>Late</span>}
                    <span className={styles.itemWhen}>{stamp(d.receivedAt)}</span>
                  </div>
                  <span className={styles.sub}>
                    {[d.senderName, d.senderBank, d.senderAccountNumber].filter(Boolean).join(" · ") || "Sender not given"}
                  </span>
                  {(d.recordedBy || d.note) && (
                    <span className={styles.sub}>
                      {d.recordedBy ? `Recorded by ${d.recordedBy.name}` : ""}
                      {d.recordedBy && d.note ? " · " : ""}
                      {d.note ?? ""}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(t.payouts?.length ?? 0) > 0 && (
          <Section title="Payouts">
            <ul className={styles.list}>
              {[...t.payouts!].sort((a, b) => b.attempt - a.attempt).map((p) => {
                const ps = statusOf(p.status);
                return (
                  <li key={p.id} className={styles.item}>
                    <div className={styles.itemHead}>
                      <strong>
                        Attempt {p.attempt} · {moneyOr(p.amount, p.currency)}
                      </strong>
                      <span className={pageStyles.status} data-tone={ps.tone}>
                        {ps.label}
                      </span>
                      {p.simulated && <span className={styles.flag}>Simulated</span>}
                    </div>
                    <span className={styles.sub}>
                      Ref {p.reference} · sent {stamp(p.createdAt)}
                      {p.settledAt ? ` · settled ${stamp(p.settledAt)}` : ""}
                    </span>
                    {p.approvedBy && <span className={styles.sub}>Approved by {p.approvedBy.name}</span>}
                    {p.failureReason && <span className={styles.failNote}>{p.failureReason}</span>}
                    {p.note && <span className={styles.sub}>{p.note}</span>}
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        {t.refund && (
          <Section title="Refund">
            <Fields
              fields={[
                { label: "Amount", value: moneyOr(t.refund.amount, t.refund.currency) },
                { label: "Reference", value: str(t.refund.reference) },
                { label: "Refunded", value: stamp(t.refund.refundedAt) },
              ]}
            />
          </Section>
        )}

        <Section title="Beneficiary">
          <Fields fields={beneficiaryOf(t)} />
        </Section>

        {parties.map((p) => (
          <Section key={p.title} title={p.title}>
            <Fields fields={p.fields} />
          </Section>
        ))}

        <Section title="Documents">
          {docs.length ? (
            <ul className={styles.docs}>
              {docs.map((d) => (
                <li key={d.id}>
                  <button type="button" className={styles.doc} onClick={() => viewDocument(d)} disabled={opening === d.id}>
                    <IconFileText size={20} color="#667085" />
                    <span className={styles.docText}>
                      <span className={styles.strong}>{d.fileName || "Document"}</span>
                      <span className={styles.sub}>
                        {[d.group, str(d.kind), str(d.number)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    {opening === d.id ? <Loader size={16} color="#97ad05" /> : <IconExternalLink size={16} color="#667085" />}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.none}>No documents</p>
          )}
        </Section>

        <Section
          title="Status"
          aside={
            <span className={pageStyles.status} data-tone={status.tone}>
              {status.label}
            </span>
          }
        >
          <Timeline steps={timelineOf(t)} />
        </Section>

        {(t.events?.length ?? 0) > 0 && (
          <Section title="Activity">
            <ul className={styles.list}>
              {[...t.events!].reverse().map((e, i) => (
                <li key={`${e.type}-${e.at}-${i}`} className={styles.item}>
                  <div className={styles.itemHead}>
                    <strong>{words(e.type)}</strong>
                    <span className={styles.itemWhen}>{stamp(e.at)}</span>
                  </div>
                  <span className={styles.sub}>
                    {[e.actorName, e.fromStatus && e.toStatus ? `${words(e.fromStatus)} → ${words(e.toStatus)}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    );
  };

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size={640}
      padding={0}
      title={<span className={styles.drawerTitle}>Transfer details</span>}
      closeButtonProps={{ ...closeButtonProps, mr: 24 }}
      scrollAreaComponent={ScrollArea.Autosize}
      classNames={{ header: styles.drawerHeader }}
    >
      {body()}
    </Drawer>
  );
}
