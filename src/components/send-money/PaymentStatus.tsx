"use client";

import { ReactNode, useRef } from "react";
import { FileIcon } from "./DocumentDetails";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Payment status — verifying (16007:183837) · action required (16007:184939)
// · processing (16007:187695, longer timeline 16029:197844) · completed (16007:186586)

// received: the API's IN_REVIEW, the deposit has landed and the payment is in review
export type PaymentState = "verifying" | "action_required" | "received" | "processing" | "completed";

export type TimelineStep = {
  title: string;
  time?: string;
  state: "done" | "current" | "upcoming";
};

export type StatusData = {
  beneficiaryName: string;
  amountText: string; // what was paid in, e.g. ₦2,050,000.00
  reference: string | null;
  depositBank: string;
  amountReceived: string | null; // from the API once the deposit is matched
  evidence: File | null;
  evidenceUploadedAt: string | null;
  details: { label: string; value: string }[];
  timeline: TimelineStep[];
  /** Why verification failed (action required) */
  rejection?: { title: string; message: string; difference: string | null };
};

const HERO: Record<PaymentState, { icon: string; title: string; badge: string; tone: string }> = {
  verifying: { icon: "status-verifying", title: "We’re verifying your deposit", badge: "Payment under verification", tone: "info" },
  action_required: { icon: "status-action", title: "Action required", badge: "", tone: "danger" },
  received: { icon: "status-completed", title: "Payment received", badge: "In review", tone: "success" },
  processing: { icon: "status-processing", title: "We are processing your payment", badge: "Processing", tone: "warning" },
  completed: { icon: "status-completed", title: "Payment completed", badge: "Completed", tone: "success" },
};

const POSSIBLE_REASONS = [
  "Paid a different amount, or split into several transfers",
  "Evidence shows a different amount or date",
  "Payment made after the account expired",
];

function message(state: PaymentState, d: StatusData) {
  switch (state) {
    case "verifying":
      return `We have your evidence and are checking that ${d.amountText} reached the virtual account.`;
    case "action_required":
      return "We could not verify this payment. See the reason below and fix it to continue.";
    case "received":
      return `We've received ${d.amountText}. Your payment to ${d.beneficiaryName} is now in review.`;
    case "processing":
      return `Your payment to ${d.beneficiaryName} is on its way`;
    case "completed":
      return `${d.amountText} has been sent to ${d.beneficiaryName}. A receipt is ready.`;
  }
}

function Field({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className={styles.statusField}>
      <span className={styles.captionLabel}>{label}</span>
      <span className={styles.statusFieldValue} data-danger={danger || undefined}>{value}</span>
    </div>
  );
}

function DepositRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className={styles.summaryRow}>
      <span className={styles.summaryLabel}>{label}</span>
      <span className={styles.summaryValue}>{value}</span>
    </div>
  );
}

export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className={styles.timeline}>
      {steps.map((step, i) => {
        const prev = steps[i - 1];
        return (
          <li key={`${step.title}-${i}`} className={styles.timelineItem} data-state={step.state}>
            <span className={styles.timelineRail}>
              {/* a connector is green once the step above it is done */}
              <span
                className={styles.timelineLine}
                data-hidden={i === 0 || undefined}
                data-done={prev?.state === "done" || undefined}
              />
              <span className={styles.timelineDot} data-state={step.state}>
                <Icon name={`step-check-${step.state}`} />
              </span>
              <span
                className={styles.timelineLine}
                data-hidden={i === steps.length - 1 || undefined}
                data-done={step.state === "done" || undefined}
              />
            </span>
            <span className={styles.timelineText}>
              <span className={styles.timelineTitle}>{step.title}</span>
              {step.time && <span className={styles.timelineTime}>{step.time}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function PaymentStatus({
  state,
  data,
  onReplaceEvidence,
  actions,
}: {
  state: PaymentState;
  data: StatusData;
  onReplaceEvidence: (file: File) => void;
  /** Phones: the receipt and details buttons, inside this card (Figma 16108:176810) */
  actions?: ReactNode;
}) {
  const hero = HERO[state];
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.statusPage}>
      {/* Hero */}
      <section className={`${styles.card} ${styles.statusHero}`} aria-live="polite">
        <span className={styles.statusIcon} data-spin={state === "verifying" || undefined}>
          <Icon name={hero.icon} />
        </span>
        <div className={styles.statusHeading}>
          <h2 className={styles.statusTitle}>{hero.title}</h2>
          <p className={styles.statusMessage}>{message(state, data)}</p>
        </div>
        {state === "action_required" && (
          <span className={`${styles.statusBadge} ${styles.mobileOnly}`} data-tone="info">
            {HERO.verifying.badge}
          </span>
        )}
        {state === "action_required" && data.rejection ? (
          <div className={styles.statusAlert} role="alert">
            <Icon name="alert-danger" />
            <span className={styles.noticeText}>
              <span className={styles.noticeTitle}>{data.rejection.title}</span>
              <span>{data.rejection.message}</span>
            </span>
          </div>
        ) : (
          hero.badge && (
            <span className={styles.statusBadge} data-tone={hero.tone}>
              {hero.badge}
            </span>
          )
        )}
        {state !== "action_required" && data.reference && (
          // phones show it while verifying too (Figma 16108:173841)
          <span className={`${styles.statusRef} ${state === "verifying" ? styles.mobileOnly : ""}`}>
            Reference {data.reference}
          </span>
        )}
        {actions && <div className={styles.heroActions}>{actions}</div>}
      </section>

      {/* Action required: what went wrong */}
      {state === "action_required" && (
        <>
          <section className={`${styles.card} ${styles.statusCardTight}`}>
            <div className={styles.statusAmounts}>
              <Field label="Amount due" value={data.amountText} />
              <Field label="Amount received" value={data.amountReceived ?? "—"} danger />
              <Field label="Difference" value={data.rejection?.difference ?? "—"} danger />
            </div>
            <div className={styles.divider} />
            <div className={styles.reasons}>
              <span className={styles.reasonsTitle}>Possible reasons</span>
              <ul>
                {POSSIBLE_REASONS.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className={`${styles.card} ${styles.statusCardTight} ${styles.cardRoomy}`}>
            <h3 className={styles.subTitle}>Your evidence</h3>
            {data.evidence && (
              <div className={styles.fileRow}>
                <span className={styles.fileMain}>
                  <FileIcon name={data.evidence.name} />
                  <span className={styles.fileText}>
                    <span className={styles.fileName}>{data.evidence.name}</span>
                    <span className={styles.fileMeta}>
                      <Icon name="check-circle" />
                      Uploaded {data.evidenceUploadedAt}
                      {data.amountReceived ? ` · shows ${data.amountReceived}` : ""}
                    </span>
                  </span>
                </span>
                <button type="button" className={styles.replaceBtn} onClick={() => fileInput.current?.click()}>
                  Replace
                </button>
              </div>
            )}
            <input
              ref={fileInput}
              id="replace-evidence"
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              hidden
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                if (file) onReplaceEvidence(file);
                e.currentTarget.value = "";
              }}
            />
          </section>
        </>
      )}

      {/* Details + status timeline */}
      <div className={styles.statusRow}>
        <div className={styles.statusLeft}>
          <section className={styles.card} aria-labelledby="payment-details-title">
            <div className={styles.cardHead}>
              <h2 id="payment-details-title" className={styles.cardTitle}>Payment Details</h2>
              <div className={styles.divider} />
            </div>
            <div className={styles.summaryList}>
              {data.details.map((row) => (
                <div key={row.label} className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>{row.label}</span>
                  <span className={styles.summaryValue}>{row.value}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Phones: "Your Deposit" as a list (Figma 16108:173841 · 16108:176933) */}
          <section className={`${styles.card} ${styles.mobileOnly}`} aria-labelledby="deposit-title">
            <div className={styles.cardHead}>
              <h2 id="deposit-title" className={styles.cardTitle}>Your Deposit</h2>
              <div className={styles.divider} />
            </div>
            <div className={styles.summaryList}>
              <DepositRow label="Amount due" value={data.amountText} />
              {state !== "action_required" && (
                <DepositRow
                  label="Amount received"
                  value={
                    data.amountReceived ??
                    (state === "verifying" ? (
                      <span className={`${styles.statusBadge} ${styles.badgeSmall}`} data-tone="info">Being checked</span>
                    ) : (
                      "—"
                    ))
                  }
                />
              )}
              <DepositRow label="Paid into" value={data.depositBank || "—"} />
              <DepositRow label="Reference" value={data.reference ?? "—"} />
              {state !== "action_required" && (
                <>
                  <DepositRow label="Beneficiary" value={data.beneficiaryName || "—"} />
                  <DepositRow label="Evidence" value={data.evidence?.name ?? "—"} />
                </>
              )}
            </div>
          </section>

          <section className={`${styles.card} ${styles.statusFacts}`}>
            <Field label="Deposited to" value={data.depositBank || "—"} />
            <Field label="Amount due" value={data.amountText} />
            <Field label="Reference" value={data.reference ?? "—"} />
            <Field label="Evidence" value={data.evidence?.name ?? "—"} />
          </section>
        </div>

        <section className={`${styles.card} ${styles.statusTimelineCard}`} aria-labelledby="status-title">
          <div className={styles.cardHead}>
            <h2 id="status-title" className={styles.cardTitle}>Status</h2>
            <div className={styles.divider} />
          </div>
          <Timeline steps={data.timeline} />
        </section>
      </div>
    </div>
  );
}

/** Opens the file picker for replacing the evidence (used by the footer's "Re-upload evidence") */
export const openEvidencePicker = () => document.getElementById("replace-evidence")?.click();
