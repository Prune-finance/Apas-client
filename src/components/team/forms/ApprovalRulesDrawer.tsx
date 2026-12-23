"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Drawer, Menu } from "@mantine/core";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { VOLUME_CURRENCIES } from "@/lib/data/dashboard/format";
import { changedRules, rulesProblem, type ApprovalRules } from "@/lib/data/team/roles";
import closeIcon from "@/assets/icons/team/close.svg";
import chevronSmall from "@/assets/icons/team/chevron-small.svg";
import warningIcon from "@/assets/icons/team/warning.svg";
import bellIcon from "@/assets/icons/team/bell.svg";
import userPlusIcon from "@/assets/icons/team/user-plus.svg";
import tickIcon from "@/assets/icons/team/checkbox-tick.svg";
import dotIcon from "@/assets/icons/team/dot.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/rules.module.scss";

export type Person = { id: string; name: string; firstName: string };

type Props = {
  opened: boolean;
  onClose: () => void;
  rules: ApprovalRules;
  onSave: (rules: ApprovalRules) => Promise<boolean> | boolean;
  saving?: boolean;
  /** active Admins and Approvers */
  approvers: Person[];
  /** Admins and Approvers who haven't accepted their invite yet */
  invitedApprovers: Person[];
  onRemind: (person: Person) => void;
  /** a reminder is being sent to this person */
  reminding?: string | null;
  /** the backend's warnings for the saved rules (GET /team/approval-rules) */
  warnings?: string[];
  lastChanged?: string;
};

const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Digits and one point, at most 2 decimals, grouped in thousands. */
function amountInput(raw: string) {
  const clean = raw.replace(/[^\d.]/g, "");
  const [whole = "", ...rest] = clean.split(".");
  const decimals = rest.join("").slice(0, 2);
  const grouped = whole.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return clean.includes(".") ? `${grouped || "0"}.${decimals}` : grouped;
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={styles.toggle}
      onClick={() => onChange(!checked)}
    />
  );
}

function AmountField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: { currency: string; amount: string };
  onChange: (v: { currency: string; amount: string }) => void;
}) {
  return (
    <div className={styles.amountField}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.amount}>
        <Menu position="bottom-start" offset={8} withinPortal classNames={{ dropdown: list.menu, item: list.menuItem }}>
          <Menu.Target>
            <button type="button" className={styles.currencyBtn} aria-label={`Currency, ${value.currency}`}>
              <CountryFlag code={currencyFlagCode(value.currency)} size={24} round />
              {value.currency}
              <Image src={chevronSmall} alt="" width={16} height={16} />
            </button>
          </Menu.Target>
          <Menu.Dropdown>
            {VOLUME_CURRENCIES.map((c) => (
              <Menu.Item
                key={c}
                leftSection={<CountryFlag code={currencyFlagCode(c)} size={20} round />}
                onClick={() => onChange({ ...value, currency: c })}
              >
                {c}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <span className={styles.amountText}>
          <span>Amount</span>
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={value.amount}
            onChange={(e) => onChange({ ...value, amount: amountInput(e.target.value) })}
          />
        </span>
      </div>
      <p className={styles.note}>Other currencies are converted at the day&apos;s rate.</p>
    </div>
  );
}

/** Edit approval rules (Figma 16422:252173). */
export default function ApprovalRulesDrawer({
  opened,
  onClose,
  rules,
  onSave,
  saving,
  approvers,
  invitedApprovers,
  onRemind,
  reminding,
  warnings = [],
  lastChanged,
}: Props) {
  const [problem, setProblem] = useState<string | null>(null);
  const [draft, setDraft] = useState(rules);
  // each opening starts from the saved rules
  useEffect(() => {
    if (opened) {
      setDraft(rules);
      setProblem(null);
    }
  }, [opened, rules]);

  const changed = useMemo(() => changedRules(rules, draft), [rules, draft]);
  const set = <K extends keyof ApprovalRules>(key: K, value: ApprovalRules[K]) => {
    setProblem(null);
    setDraft((d) => ({ ...d, [key]: value }));
  };

  // two approvals can't happen when there aren't enough people to give them
  const needsTwo = draft.approvals === 2 || draft.largeTransfer.enabled;
  const enough = approvers.length - (draft.noSelfApproval ? 1 : 0) >= 2;
  const next = invitedApprovers[0];
  const shortWarning = (() => {
    if (!needsTwo || enough) return null;
    const scope = draft.approvals === 2 ? "A transfer" : "A large transfer";
    const until = next ? `until ${next.name} joins` : "until you add another Approver";
    if (!approvers.length) return `No one can approve right now. Transfers can't be approved ${until}.`;
    const who = `${approvers.length === 1 ? "Only 1 person" : `Only ${approvers.length} people`} can approve right now: ${joinNames(approvers.map((a) => a.name))}.`;
    const starter = approvers.length === 1 ? "they start" : approvers.length === 2 ? "either of them starts" : "one of them starts";
    return `${who} ${scope} that ${starter} can't get 2 approvals ${until}.`;
  })();

  // unchanged: the backend's own warnings for these rules; edited: worked out here
  const notes = changed.size ? (shortWarning ? [shortWarning] : []) : warnings;

  const save = async () => {
    const why = rulesProblem(draft);
    if (why) return setProblem(why);
    if (await onSave(draft)) onClose();
  };

  const badge = (name: string) => (changed.has(name) ? <span className={styles.changed}>Changed</span> : null);

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size={568}
      withCloseButton={false}
      padding={0}
      classNames={{ content: styles.content, body: styles.body }}
      aria-labelledby="rules-title"
    >
      <div className={styles.scroll}>
        <div className={styles.header}>
          <div className={styles.heading}>
            {/* focus starts on the title, not the close button */}
            <h2 id="rules-title" tabIndex={-1} data-autofocus style={{ outline: "none" }}>
              Edit approval rules
            </h2>
            <p>Changes apply to transfers started after you save. Transfers already waiting keep the old rules.</p>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <Image src={closeIcon} alt="" width={24} height={24} />
          </button>
        </div>

        <div className={styles.rule} />

        <div className={styles.sections}>
          {/* TRANSFERS */}
          <div className={styles.section}>
            <p className={styles.label}>TRANSFERS</p>
            <p className={styles.note}>Approval for every transaction</p>
            <div className={styles.segmented} role="radiogroup" aria-label="Approvals for every transfer">
              {([1, 2] as const).map((n) => (
                <button key={n} type="button" role="radio" aria-checked={draft.approvals === n} onClick={() => set("approvals", n)}>
                  {n === 1 ? "1 approval" : "2 approvals"}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.card} data-open={draft.largeTransfer.enabled || undefined}>
            <div className={styles.cardTop}>
              <div className={styles.cardTitle}>
                <span>
                  <strong>Ask for 2 approvals on large transfers</strong>
                  {badge("largeTransfer")}
                </span>
                <Toggle
                  label="Ask for 2 approvals on large transfers"
                  checked={draft.largeTransfer.enabled}
                  onChange={(enabled) => set("largeTransfer", { ...draft.largeTransfer, enabled })}
                />
              </div>
              <p className={styles.note}>From this amount, two different people must sign off.</p>
            </div>
            {draft.largeTransfer.enabled && (
              <AmountField
                id="rule-large"
                label="Large transfer amount"
                value={draft.largeTransfer}
                onChange={(v) => set("largeTransfer", { ...draft.largeTransfer, ...v })}
              />
            )}
          </div>

          {notes.length > 0 && (
            <>
              {notes.map((note) => (
                <div key={note} className={styles.warning} role="note">
                  <Image src={warningIcon} alt="" width={24} height={24} />
                  <p>{note}</p>
                </div>
              ))}
              {next && (
                <button
                  type="button"
                  className={styles.reminder}
                  onClick={() => onRemind(next)}
                  disabled={reminding === next.id}
                >
                  <Image src={bellIcon} alt="" width={24} height={24} />
                  Send {next.firstName} a reminder
                </button>
              )}
            </>
          )}

          <div className={styles.card} data-open={draft.smallTransfer.enabled || undefined}>
            <div className={styles.cardTop}>
              <div className={styles.cardTitle}>
                <span>
                  <strong>Let small transfers skip approval</strong>
                  {badge("smallTransfer")}
                </span>
                <Toggle
                  label="Let small transfers skip approval"
                  checked={draft.smallTransfer.enabled}
                  onChange={(enabled) => set("smallTransfer", { ...draft.smallTransfer, enabled })}
                />
              </div>
              <p className={styles.note}>Transfers under an amount you choose go straight through.</p>
            </div>
            {draft.smallTransfer.enabled && (
              <AmountField
                id="rule-small"
                label="Small transfer amount"
                value={draft.smallTransfer}
                onChange={(v) => set("smallTransfer", { ...draft.smallTransfer, ...v })}
              />
            )}
          </div>

          {/* WHO CAN APPROVE */}
          <div className={styles.section}>
            <p className={styles.label}>WHO CAN APPROVE</p>
            <div className={styles.who}>
              <Image src={userPlusIcon} alt="" width={24} height={24} />
              <p>Admins and Approvers. Change who has these roles in Team members.</p>
            </div>
            <div className={styles.card}>
              <div className={styles.cardTop}>
                <div className={styles.cardTitle}>
                  <span>
                    <strong>No one approves their own transfer</strong>
                    {badge("noSelfApproval")}
                  </span>
                  <Toggle
                    label="No one approves their own transfer"
                    checked={draft.noSelfApproval}
                    onChange={(v) => set("noSelfApproval", v)}
                  />
                </div>
                <p className={styles.note}>Recommended.</p>
              </div>
            </div>
          </div>

          {/* BENEFICIARIES */}
          <div className={styles.section}>
            <p className={styles.label}>BENEFICIARIES</p>
            <div className={styles.card} data-open={draft.beneficiaryApproval || undefined}>
              <div className={styles.cardTop}>
                <div className={styles.cardTitle}>
                  <span>
                    <strong>New beneficiaries need approval</strong>
                    {badge("beneficiaryApproval")}
                  </span>
                  <Toggle
                    label="New beneficiaries need approval"
                    checked={draft.beneficiaryApproval}
                    onChange={(v) => set("beneficiaryApproval", v)}
                  />
                </div>
                <p className={styles.note}>Before their first payment.</p>
              </div>
              {draft.beneficiaryApproval && (
                <>
                  <div className={styles.split} />
                  <div className={styles.cardTop}>
                    <label className={styles.checkRow}>
                      <input
                        type="checkbox"
                        checked={draft.beneficiaryBankChange}
                        onChange={(e) => set("beneficiaryBankChange", e.target.checked)}
                      />
                      <span className={styles.box}>
                        <Image src={tickIcon} alt="" width={15} height={15} />
                      </span>
                      <strong>Also when bank details change</strong>
                      {badge("beneficiaryBankChange")}
                    </label>
                    <p className={styles.note}>A changed account number is a common sign of invoice fraud.</p>
                  </div>
                </>
              )}
            </div>
          </div>

          {problem && (
            <div className={styles.warning} role="alert">
              <Image src={warningIcon} alt="" width={24} height={24} />
              <p>{problem}</p>
            </div>
          )}

          {lastChanged && <p className={styles.note}>{lastChanged}</p>}
        </div>
      </div>

      <div className={styles.footer}>
        <span className={styles.unsaved} aria-live="polite">
          {changed.size > 0 && (
            <>
              <Image src={dotIcon} alt="" width={8} height={8} />
              {changed.size} unsaved {changed.size === 1 ? "change" : "changes"}
            </>
          )}
        </span>
        <div className={styles.footerBtns}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={styles.save} disabled={!changed.size || saving} onClick={save}>
            Save rules
          </button>
        </div>
      </div>
    </Drawer>
  );
}
