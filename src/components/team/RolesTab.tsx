import Image from "next/image";
import type { ApprovalRules, RoleKey } from "@/lib/data/team/roles";
import RoleMatrixTable from "@/components/team/tables/RoleMatrixTable";
import pencilIcon from "@/assets/icons/team/pencil.svg";
import approvalIcon from "@/assets/icons/team/rule-approval.svg";
import selfIcon from "@/assets/icons/team/rule-self.svg";
import beneficiaryIcon from "@/assets/icons/team/rule-beneficiary.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/team.module.scss";

/** The rules in words, as the card shows them. */
function summary(rules: ApprovalRules) {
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
  counts,
  onEditRules,
}: {
  rules: ApprovalRules;
  counts: Partial<Record<RoleKey, number>>;
  onEditRules?: () => void;
}) {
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
          {summary(rules).map((r) => (
            <li key={r.title} className={styles.rule}>
              <span className={styles.ruleIcon}>
                <Image src={r.icon} alt="" width={24} height={24} />
              </span>
              <span className={styles.ruleText}>
                <strong>{r.title}</strong>
                <span>{r.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <RoleMatrixTable counts={counts} />
    </>
  );
}
