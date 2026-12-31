"use client";

import { ReactNode, useEffect, useState } from "react";
import { CopyButton, Loader, UnstyledButton } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { Dropzone, MIME_TYPES } from "@mantine/dropzone";
import dayjs from "dayjs";
import { Icon } from "./Icon";
import { rejectionMessage, UPLOAD_MAX_BYTES } from "@/lib/data/send-money/documents";
import { documentName, documentSize, FileIcon, fileSize, PaymentDocument } from "./DocumentDetails";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Pay and Verify (16007:181134) · with proof uploaded (16022:194805)

const ACCOUNT_LIFETIME_SECONDS = 30 * 60;
const URGENT_SECONDS = 5 * 60;

export type ReviewData = {
  amountText: string; // e.g. ₦2,000,000.00
  sendCurrency: string;
  depositBank: string;
  /** One-time virtual account to pay into: comes from the API (not connected yet) */
  virtualAccount: {
    accountNumber: string;
    accountName: string;
    reference: string;
    expiresAt?: string | null;
  } | null;
  beneficiary: { name: string; bank: string; accountLine: string };
  summary: { label: string; value: string }[];
  totalDebit: string;
  narration: string;
  documents: PaymentDocument[];
  sender: { name: string; accountLine: string };
  onBehalf: { name: string; accountNumber: string; swift: string; address: string } | null;
  intermediary: { name: string; swift: string; country: string } | null;
};

function CopyRow({ label, value, disabled }: { label: string; value: string | null; disabled?: boolean }) {
  return (
    <div className={styles.copyRow}>
      <div className={styles.copyText}>
        <span className={styles.copyLabel}>{label}</span>
        <span className={styles.copyValue}>{value ?? "—"}</span>
      </div>
      <CopyButton value={value ?? ""} timeout={1500}>
        {({ copied, copy }) => (
          <button type="button" className={styles.copyBtn} onClick={copy} disabled={!value || disabled}>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </CopyButton>
    </div>
  );
}

const NOTICE_ICON = { info: "alert-info", warning: "alert-warning", danger: "alert-danger" } as const;

function Notice({
  tone,
  title,
  children,
}: {
  tone: keyof typeof NOTICE_ICON;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.notice} data-tone={tone} role={tone === "danger" ? "alert" : undefined}>
      <Icon name={NOTICE_ICON[tone]} />
      <div className={styles.noticeText}>
        <span className={styles.noticeTitle}>{title}</span>
        <span>{children}</span>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={styles.summaryRow} data-strong={strong || undefined}>
      <span className={styles.summaryLabel}>{label}</span>
      <span className={styles.summaryValue}>{value}</span>
    </div>
  );
}

function Caption({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.caption}>
      <span className={styles.captionLabel}>{label}</span>
      <span className={styles.captionValue}>{value}</span>
    </div>
  );
}

function FileStatus({
  name,
  meta,
  actions,
  onToggle,
  open,
  state = "uploaded",
}: {
  name: string;
  meta: string;
  actions?: ReactNode;
  onToggle?: () => void;
  open?: boolean;
  state?: "uploading" | "uploaded" | "failed";
}) {
  return (
    <div className={styles.fileRow}>
      <UnstyledButton className={styles.fileMain} onClick={onToggle} aria-expanded={onToggle ? !!open : undefined}>
        <FileIcon name={name} />
        <span className={styles.fileText}>
          <span className={styles.fileName}>{name}</span>
          <span className={styles.fileMeta} data-failed={state === "failed" || undefined}>
            {state === "uploading" ? (
              <Loader size={12} color="#97ad05" />
            ) : state === "failed" ? (
              <IconInfoCircle size={14} aria-hidden="true" />
            ) : (
              <Icon name="check-circle" />
            )}
            {meta}
          </span>
        </span>
      </UnstyledButton>
      {actions}
    </div>
  );
}

const preview = (file: File) => window.open(URL.createObjectURL(file), "_blank", "noopener");

export default function ReviewAndPay({
  data,
  proof,
  onProof,
  proofUpload = "uploaded",
  proofError,
  onRetryProof,
  onEdit,
  onExpiredChange,
  onGenerateNewAccount,
}: {
  data: ReviewData;
  proof: File | null;
  onProof: (file: File | null) => void;
  /** POST /send-money/documents (purpose PROOF_OF_PAYMENT) for the attached proof */
  proofUpload?: "uploading" | "uploaded" | "failed";
  proofError?: string | null;
  onRetryProof?: () => void;
  onEdit: () => void;
  /** Tells the page when the account expires, so it can turn off Submit payment */
  onExpiredChange?: (expired: boolean) => void;
  /** "Generate new virtual account": PIN and bank again, then POST /transfers/:id/virtual-account */
  onGenerateNewAccount?: () => void;
}) {
  // a proof file turned away before upload (wrong type or over 5MB)
  const [proofRejected, setProofRejected] = useState<string | null>(null);

  // The virtual account expires at the API's expiresAt (30 minutes after it was made)
  const expiresAt = data.virtualAccount?.expiresAt ? dayjs(data.virtualAccount.expiresAt) : null;
  const newDeadline = () =>
    expiresAt?.isValid() ? expiresAt : dayjs().add(ACCOUNT_LIFETIME_SECONDS, "second");
  const [deadline, setDeadline] = useState(newDeadline);
  const [left, setLeft] = useState(ACCOUNT_LIFETIME_SECONDS);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, deadline.diff(dayjs(), "second")));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadline]);
  const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
  // Figma 16022:195674: the last 5 minutes turn the countdown red and add a warning
  const urgent = left > 0 && left < URGENT_SECONDS;
  // Figma 16022:196597: at 00:00 the account stops accepting payments
  const expired = left === 0;
  useEffect(() => onExpiredChange?.(expired), [expired, onExpiredChange]);

  // A new one-time account: the page asks for the PIN and bank, then the API
  // makes it (this screen then starts again with the new account). The
  // documents and everything entered are kept.
  const generateNewAccount = () =>
    onGenerateNewAccount ? onGenerateNewAccount() : setDeadline(newDeadline());

  const [openDoc, setOpenDoc] = useState<string | null>(null);
  // phones: the summary starts short, "Show all details" opens the rest (Figma 16108:172691 · 16108:173037)
  const [showAll, setShowAll] = useState(false);

  return (
    <div className={styles.row}>
      <div className={styles.leftCol}>
        {/* Countdown */}
        <section
          className={styles.expiryCard}
          data-urgent={urgent || undefined}
          data-expired={expired || undefined}
        >
          <span className={styles.timer} role="timer" aria-label={expired ? "Expired" : `${clock} left`}>
            <Icon name={expired ? "timer-ring-expired" : urgent ? "timer-ring-urgent" : "timer-ring"} />
            <span className={styles.timerText}>{clock}</span>
          </span>
          <span className={styles.expiryText}>
            <span className={styles.expiryLabel}>
              {expired ? "This virtual account has expired" : "Account expires in"}
            </span>
            <span className={styles.expiryTitle}>
              {expired
                ? `It no longer accepts payments · Expired at ${deadline.format("h:mm A")}`
                : `Complete the transfer before ${deadline.format("h:mm A")} today`}
            </span>
          </span>
        </section>

        {urgent && (
          <Notice tone="danger" title="Less than 5 minutes left">
            Send the transfer now, or generate a new account after it expires.
          </Notice>
        )}
        {expired && (
          <Notice tone="danger" title="This virtual account has expired">
            Do not send money to it. Generate a new account to continue — your documents are kept.
          </Notice>
        )}

        {/* Pay exactly and the account: one card on phones (Figma 16108:172691) */}
        <div className={styles.payGroup}>
        <section className={styles.payCard}>
          <div className={styles.payRow}>
            <div className={styles.payText}>
              <span className={styles.payLabel}>Pay exactly</span>
              <span className={styles.payAmount}>{data.amountText}</span>
            </div>
            <CopyButton value={data.amountText} timeout={1500}>
              {({ copied, copy }) => (
                <button type="button" className={styles.copyBtn} onClick={copy}>
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
            </CopyButton>
          </div>
          <Notice tone="info" title={<>Send the exact amount: {data.amountText}</>}>
            Transfers with a different amount will be rejected and returned.
          </Notice>
        </section>

        {/* One-time virtual account */}
        <section
          className={`${styles.card} ${styles.cardRoomy} ${styles.accountCard}`}
          data-expired={expired || undefined}
          aria-labelledby="virtual-account-title"
        >
          {expired && (
            <button type="button" className={styles.regenerateBtn} onClick={generateNewAccount}>
              Generate new virtual account
            </button>
          )}
          <div className={styles.accountDetails} aria-hidden={expired || undefined}>
            <div className={styles.cardHead}>
              <div className={styles.cardHeadRow}>
                <h2 id="virtual-account-title" className={styles.cardTitle}>
                  <span className={styles.desktopOnly}>Pay to this one-time virtual account</span>
                  <span className={styles.mobileOnly}>Account details</span>
                </h2>
                <span className={`${styles.badge} ${styles.badgeRequired} ${styles.badgeDot}`}>Waiting for Payment</span>
              </div>
              <div className={styles.divider} />
            </div>
            <CopyRow label="Bank" value={data.depositBank} disabled={expired} />
            <div className={styles.divider} />
            <CopyRow label="Account number" value={data.virtualAccount?.accountNumber ?? null} disabled={expired} />
            <div className={styles.divider} />
            <CopyRow label="Account name" value={data.virtualAccount?.accountName ?? null} disabled={expired} />
            <div className={styles.divider} />
            <CopyRow label="Reference" value={data.virtualAccount?.reference ?? null} disabled={expired} />
          </div>
          {!expired && (
            <Notice tone="warning" title="This account works once">
              Send the exact amount in one transfer. This account works once, cannot be reused, and stops receiving
              funds when the timer ends.
            </Notice>
          )}
        </section>
        </div>

        {/* Proof of payment */}
        <section className={styles.card} aria-labelledby="proof-title">
          <h2 id="proof-title" className={styles.cardTitle}>Proof of Payment</h2>
          {proof ? (
            <FileStatus
              name={proof.name}
              state={proofUpload}
              meta={
                proofUpload === "uploading"
                  ? `${fileSize(proof.size)} · Uploading…`
                  : proofUpload === "failed"
                    ? proofError || "Upload failed"
                    : `${fileSize(proof.size)} · Uploaded`
              }
              actions={
                <span className={styles.fileActions}>
                  {proofUpload === "failed" && onRetryProof && (
                    <button type="button" className={styles.retryBtn} onClick={onRetryProof}>
                      Retry
                    </button>
                  )}
                  <UnstyledButton onClick={() => preview(proof)} aria-label="View proof of payment">
                    <Icon name="eye" />
                  </UnstyledButton>
                  <UnstyledButton onClick={() => onProof(null)} aria-label="Remove proof of payment">
                    <Icon name="trash-sm" />
                  </UnstyledButton>
                </span>
              }
            />
          ) : (
            <>
            <Dropzone
              className={styles.dropzone}
              data-error={proofRejected ? true : undefined}
              onDrop={(files) => {
                setProofRejected(null);
                if (files[0]) onProof(files[0]);
              }}
              onReject={(rejections) =>
                setProofRejected(rejectionMessage(rejections[0]?.errors.map((e) => e.code) ?? []))
              }
              accept={[MIME_TYPES.jpeg, MIME_TYPES.png, MIME_TYPES.pdf]}
              maxSize={UPLOAD_MAX_BYTES}
              multiple={false}
            >
              <div className={styles.dropInner}>
                <Icon name="upload-cloud" />
                <span className={styles.dropText}>
                  Drag &amp; drop file to Upload or <span>Browse</span>
                </span>
                <span className={styles.dropFormats}>Supported formats: JPEG, PNG, PDF · 5MB max</span>
              </div>
            </Dropzone>
            {proofRejected && (
              <span className={styles.docError} role="alert">
                <IconInfoCircle size={12} aria-hidden="true" /> {proofRejected}
              </span>
            )}
            </>
          )}
        </section>
      </div>

      <div className={styles.rightCol} data-collapsed={!showAll || undefined}>
        {/* Payment summary */}
        <section className={`${styles.card} ${styles.summaryCard}`} aria-labelledby="summary-title">
          <div className={styles.cardHeadRow}>
            <h2 id="summary-title" className={styles.cardTitle}>Payment Summary</h2>
            <button type="button" className={styles.editBtn} onClick={onEdit}>Edit</button>
          </div>
          <div className={styles.beneficiaryRow}>
            <span className={styles.initials}>
              {data.beneficiary.name
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <span className={styles.beneficiaryText}>
              <span className={styles.beneficiaryName}>{data.beneficiary.name}</span>
              {data.beneficiary.bank && <span className={styles.beneficiarySub}>{data.beneficiary.bank}</span>}
              <span className={styles.beneficiarySub}>{data.beneficiary.accountLine}</span>
            </span>
          </div>
          <div className={styles.summaryList}>
            {data.summary.map((row) => (
              <SummaryRow key={row.label} {...row} />
            ))}
          </div>
          <div className={styles.divider} />
          <SummaryRow label="Total debit" value={data.totalDebit} strong />
          {data.narration && (
            <div className={styles.summaryMore}>
              <div className={styles.divider} />
              <SummaryRow label="Narration" value={data.narration} />
            </div>
          )}
        </section>

        {/* Documents */}
        <section className={`${styles.card} ${styles.summaryMore}`} aria-labelledby="review-docs-title">
          <h2 id="review-docs-title" className={styles.cardTitle}>Document Details</h2>
          <div className={styles.divider} />
          {data.documents.map((doc) => {
            const open = openDoc === doc.id;
            return (
              <div key={doc.id} className={styles.docItem}>
                <FileStatus
                  name={documentName(doc)}
                  open={open}
                  onToggle={() => setOpenDoc(open ? null : doc.id)}
                  meta={open ? `${fileSize(documentSize(doc))} · Uploaded` : `${doc.type}, ${doc.number}`}
                  actions={
                    open ? (
                      <span className={styles.fileActions}>
                        {/* a file already on the draft has no copy here to open */}
                        {doc.file && (
                          <UnstyledButton onClick={() => doc.file && preview(doc.file)} aria-label={`View ${documentName(doc)}`}>
                            <Icon name="eye" />
                          </UnstyledButton>
                        )}
                        {/* Removing a document happens on the details step */}
                        <UnstyledButton onClick={onEdit} aria-label={`Change ${documentName(doc)}`}>
                          <Icon name="trash-sm" />
                        </UnstyledButton>
                      </span>
                    ) : (
                      <UnstyledButton className={styles.fileAction} onClick={() => setOpenDoc(doc.id)} aria-label={`Show ${documentName(doc)}`}>
                        <Icon name="chevron-down-lg" />
                      </UnstyledButton>
                    )
                  }
                />
                {open && (
                  <div className={styles.summaryList}>
                    <SummaryRow label="Document type" value={doc.type ?? "—"} />
                    <SummaryRow label="Document number" value={doc.number} />
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Additional details */}
        <section className={`${styles.card} ${styles.summaryCard} ${styles.summaryMore}`} aria-labelledby="additional-title">
          <h2 id="additional-title" className={styles.cardTitle}>Additional details</h2>
          <div className={styles.divider} />

          <div className={styles.detailBlock}>
            <span className={styles.detailIcon}><Icon name="building" /></span>
            <div className={styles.detailBody}>
              <div className={styles.detailHead}>
                <Caption label="Sender" value={data.sender.name} />
                <span className={`${styles.badge} ${styles.badgeOptional}`}>From profile</span>
              </div>
              {data.sender.accountLine && <span className={styles.beneficiarySub}>{data.sender.accountLine}</span>}
            </div>
          </div>

          {data.onBehalf && (
            <>
              <div className={styles.divider} />
              <div className={styles.detailBlock}>
                <span className={styles.detailIcon}><Icon name="user-behalf" /></span>
                <div className={styles.detailBody}>
                  <div className={styles.detailHead}>
                    <Caption label="Paying on behalf of" value={data.onBehalf.name} />
                    <button type="button" className={styles.editBtn} onClick={onEdit}>Edit</button>
                  </div>
                  <div className={styles.detailPair}>
                    <Caption label="Account number" value={data.onBehalf.accountNumber || "—"} />
                    <Caption label="SWIFT/BIC" value={data.onBehalf.swift || "—"} />
                  </div>
                  {data.onBehalf.address && <Caption label="Address" value={data.onBehalf.address} />}
                </div>
              </div>
            </>
          )}

          {data.intermediary && (
            <>
              <div className={styles.divider} />
              <div className={styles.detailBlock}>
                <span className={styles.detailIcon}><Icon name="bank-sm" /></span>
                <div className={styles.detailBody}>
                  <div className={styles.detailHead}>
                    <Caption label="Intermediary bank" value={data.intermediary.name} />
                    <button type="button" className={styles.editBtn} onClick={onEdit}>Edit</button>
                  </div>
                  <div className={styles.detailPair}>
                    <Caption
                      label={/^\d{9}$/.test(data.intermediary.swift ?? "") ? "Routing number" : "SWIFT/BIC"}
                      value={data.intermediary.swift || "—"}
                    />
                    <Caption label="Country" value={data.intermediary.country || "—"} />
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        <button
          type="button"
          className={styles.showAllBtn}
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
        >
          {showAll ? "Hide details" : "Show all details"}
          <Icon name="chevron-down-link" />
        </button>
      </div>
    </div>
  );
}
