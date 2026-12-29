"use client";

import { UnstyledButton } from "@mantine/core";

import { PrimaryBtn } from "@/ui/components/Buttons";
import { NavStore } from "@/lib/store/nav";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Phones only (hidden from 641px): the Send Money top bar, step progress and
// the footer with what's left to do. Figma: Send Money mobile (16108:172423,
// review 16108:172691, status 16108:173841).

/**
 * Top Bar - Center aligned: the menu, the step's title and "Save". The
 * progress bars below it show for the two steps of the transfer.
 */
export function MobileTopBar({
  title,
  step,
  onSave,
  saving,
}: {
  title: string;
  /** 1 or 2: "Step n of 2" with its bars; none on the status page */
  step?: 1 | 2;
  /** "Save" (save and continue later); none on the status page */
  onSave?: () => void;
  saving?: boolean;
}) {
  const toggleNav = NavStore((s) => s.toggle);
  return (
    <>
      <header className={styles.mobileBar}>
        <UnstyledButton className={styles.mobileMenu} onClick={toggleNav} aria-label="Open menu">
          <Icon name="menu" />
        </UnstyledButton>
        <h1 className={styles.mobileTitle}>{title}</h1>
        {onSave && (
          <button type="button" className={styles.mobileSave} onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        )}
      </header>
      {step && (
        <div className={styles.mobileProgress} aria-label={`Transfer details, step ${step} of 2`}>
          <div className={styles.mobileProgressText}>
            <span className={styles.mobileProgressTitle}>Transfer details</span>
            <span className={styles.mobileProgressStep}>Step {step} of 2</span>
          </div>
          <div className={styles.mobileProgressBars} aria-hidden="true">
            <span className={styles.mobileProgressBar} data-done />
            <span className={styles.mobileProgressBar} data-done={step === 2 || undefined} />
          </div>
        </div>
      )}
    </>
  );
}

export type ChecklistItem = { label: string; state: "todo" | "done" | "error" };

const CHECK_ICON = { todo: "circle-empty", done: "check-circle", error: "circle-warning-md" } as const;

/**
 * The footer pinned to the bottom: what's done (Amount, Beneficiary,
 * Document…) and the step's button. `ready` styles the button as active;
 * when not ready it still answers a tap (to show what's missing) unless
 * `disabled`.
 */
export function MobileFooter({
  items,
  label,
  onClick,
  ready = true,
  disabled,
  loading,
}: {
  items?: ChecklistItem[];
  label: string;
  onClick: () => void;
  ready?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const active = ready && !disabled;
  return (
    <div className={styles.mobileFooter} data-plain={!items?.length || undefined}>
      {!!items?.length && (
        <ul className={styles.mobileChecklist}>
          {items.map((item) => (
            <li key={item.label} className={styles.mobileCheck} data-state={item.state}>
              <Icon name={CHECK_ICON[item.state]} />
              {item.label}
            </li>
          ))}
        </ul>
      )}
      {/* Buttons - Full width (16108:178809): the shared primary button, 40px,
          16px medium. Not ready: grey, but a tap still shows what's missing. */}
      <PrimaryBtn
        text={label}
        fullWidth
        h={40}
        fz={16}
        fw={500}
        color={active ? "var(--prune-primary-600)" : "var(--prune-gray-200)"}
        // #101828: the design's static-dark text (no global token for it)
        c={active ? "#101828" : "var(--prune-text-gray-400)"}
        className={styles.mobileAction}
        data-ready={active || undefined}
        aria-disabled={!ready || undefined}
        disabled={disabled}
        loading={loading}
        action={onClick}
      />
    </div>
  );
}
