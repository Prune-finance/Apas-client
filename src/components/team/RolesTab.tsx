import Image from "next/image";
import type { ApprovalRules, RoleKey } from "@/lib/data/team/roles";
import RoleMatrixTable from "@/components/team/tables/RoleMatrixTable";
import pencilIcon from "@/assets/icons/team/pencil.svg";
import warningIcon from "@/assets/icons/team/warning.svg";
import approvalIcon from "@/assets/icons/team/rule-approval.svg";
import selfIcon from "@/assets/icons/team/rule-self.svg";
import beneficiaryIcon from "@/assets/icons/team/rule-beneficiary.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/team.module.scss";

/** A line from the backend's summary, with the icon for what it's about. */
function fromApi(line: string): { icon: string; title: string; text?: string } {
  const t = line.toLowerCase();
  const icon = t.includes("beneficiar") ? beneficiaryIcon : t.includes("own") ? selfIcon : approvalIcon;
  return { icon, title: line };
}

/** The rules in words, as the card shows them (until the backend's summary is in). */
function summary(rules: ApprovalRules): { icon: string; title: string; text?: string }[] {
  return [
    {
      icon: approvalIcon,
      title: `Every transfer needs ${rules.approvals} ${rules.approvals === 1 ? "approval" : "approvals"}`,
      text:
        rules.approvals === 1
          ? "An Approver or Admin signs it off before we send it."
          : "Two Approvers or Admins sign it off before we send it.",
    },
    rules.noSelfApproval
      ? { icon: selfIcon, title: "No one approves their own transfer", text: "The person who starts a transfer can't approve it." }
      : { icon: selfIcon, title: "People can approve their own transfer", text: "The person who starts a transfer can also approve it." },
    rules.beneficiaryApproval
      ? { icon: beneficiaryIcon, title: "New beneficiaries need approval", text: "Someone signs them off before their first payment." }
      : { icon: beneficiaryIcon, title: "New beneficiaries don't need approval", text: "They can be paid as soon as they're added." },
  ];
}

/** Roles tab (Figma 16422:251256): the approval rules, then what each role can do. */
export default function RolesTab({
  rules,
  summaryLines,
  warnings = [],
  loading,
  failed,
  onRetry,
  counts,
  onEditRules,
}: {
  rules: ApprovalRules;
  /** GET /team/approval-rules summary, e.g. "Every transfer needs 1 approval" */
  summaryLines?: string[];
  warnings?: string[];
  loading?: boolean;
  /** the rules couldn't load: say so rather than show defaults as if they were the business's */
  failed?: boolean;
  onRetry?: () => void;
  counts: Partial<Record<RoleKey, number>>;
  onEditRules?: () => void;
}) {
  const items = summaryLines?.length ? summaryLines.map(fromApi) : loading || failed ? [] : summary(rules);
  return (
    <>
      <section className={styles.rulesCard} aria-labelledby="approval-rules">
        <div className={styles.rulesHead}>
          <h2 id="approval-rules">Approval rules</h2>
          {onEditRules && (
            <button type="button" className={`${styles.editRule} ${list.focusRing}`} onClick={onEditRules}>
              <Image src={pencilIcon} alt="" width={20} height={20} />
              <span>Edit rule</span>
            </button>
          )}
        </div>
        <ul className={styles.rules}>
          {loading && !items.length && (
            <li className={styles.rule}>
              <span className={styles.ruleText}>
                <span>Loading the approval rules…</span>
              </span>
            </li>
          )}
          {failed && !items.length && (
            <li className={styles.rule} role="alert">
              <span className={styles.ruleIcon}>
                <Image src={warningIcon} alt="" width={24} height={24} />
              </span>
              <span className={styles.ruleText}>
                <strong>Couldn&apos;t load the approval rules</strong>
                {onRetry && (
                  <button type="button" className={`${styles.editRule} ${list.focusRing}`} onClick={onRetry}>
                    <span>Try again</span>
                  </button>
                )}
              </span>
            </li>
          )}
          {items.map((r) => (
            <li key={r.title} className={styles.rule}>
              <span className={styles.ruleIcon}>
                <Image src={r.icon} alt="" width={24} height={24} />
              </span>
              <span className={styles.ruleText}>
                <strong>{r.title}</strong>
                {r.text && <span>{r.text}</span>}
              </span>
            </li>
          ))}
        </ul>
        {warnings.map((w) => (
          <p key={w} className={styles.rulesWarning} role="note">
            <Image src={warningIcon} alt="" width={24} height={24} />
            {w}
          </p>
        ))}
      </section>

      <RoleMatrixTable counts={counts} />
    </>
  );
}
