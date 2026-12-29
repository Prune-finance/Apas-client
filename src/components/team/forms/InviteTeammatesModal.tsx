"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Loader, Modal } from "@mantine/core";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { inviteMembers } from "@/lib/api/team";
import type { InviteResult, TeamRoleOption } from "@/lib/data/team/types";
import {
  ROLE_DEFS,
  domainOf,
  isEmail,
  splitEmails,
  type RoleKey,
} from "@/lib/data/team/roles";
import closeIcon from "@/assets/icons/team/close.svg";
import chipClose from "@/assets/icons/team/chip-close.svg";
import warningIcon from "@/assets/icons/team/warning.svg";
import radioChecked from "@/assets/icons/team/radio-checked.svg";
import styles from "@/components/team/styles/invite.module.scss";

type Props = {
  opened: boolean;
  onClose: () => void;
  onInvited: () => void;
  /** GET /team/roles, by the design's role */
  roles: Partial<Record<RoleKey, TeamRoleOption>>;
  companyName?: string;
  /** the business's domain (GET /team/members meta): other domains get a warning */
  businessDomain?: string | null;
  /** used when the business's domain isn't known */
  myEmail?: string;
};

/**
 * Invite teammates (Figma 16422:250855): one or more emails and a role.
 * One POST /team/invites with all the emails and the role's key.
 */
export default function InviteTeammatesModal({
  opened,
  onClose,
  onInvited,
  roles,
  companyName,
  businessDomain,
  myEmail,
}: Props) {
  const { handleSuccess, handleError } = useNotification();
  const inputRef = useRef<HTMLInputElement>(null);
  const [emails, setEmails] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState<RoleKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  // emails the backend refused, with its reason for each
  const [refused, setRefused] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const company = companyName?.trim() || "your business";
  const domain =
    (businessDomain ?? "").trim().toLowerCase() || domainOf(myEmail);
  const external = domain ? emails.filter((e) => domainOf(e) !== domain) : [];

  const reset = () => {
    setRefused({});
    setEmails([]);
    setDraft("");
    setRole(null);
    setError(null);
  };

  const close = () => {
    if (sending) return;
    reset();
    onClose();
  };

  /** Adds what's typed; what isn't an email stays in the box with an error. */
  const commit = (text: string) => {
    const parts = splitEmails(text);
    if (!parts.length) return;
    const bad = parts.filter((p) => !isEmail(p));
    const good = parts.filter(isEmail);
    setEmails((list) => [...list, ...good.filter((e) => !list.includes(e))]);
    setDraft(bad.join(", "));
    setError(
      bad.length
        ? `${bad.join(", ")} ${bad.length === 1 ? "isn't" : "aren't"} a valid email address.`
        : null,
    );
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === ";") {
      e.preventDefault();
      commit(draft);
    } else if (e.key === "Backspace" && !draft && emails.length) {
      setEmails((list) => list.slice(0, -1));
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    if (/[\s,;]/.test(text)) {
      e.preventDefault();
      commit(`${draft} ${text}`);
    }
  };

  const remove = (email: string) => {
    setEmails((list) => list.filter((e) => e !== email));
    setRefused(({ [email]: _gone, ...rest }) => rest);
  };
  const refusedList = Object.entries(refused);

  const selected = role ? roles[role] : undefined;
  const pending = draft.trim() ? splitEmails(draft).filter(isEmail) : [];
  const canSend = !!selected && emails.length + pending.length > 0 && !sending;

  const send = async () => {
    // an address still being typed counts too
    const all = [...emails, ...pending.filter((e) => !emails.includes(e))];
    if (!selected || !all.length) return;
    setSending(true);
    setError(null);
    try {
      // one call for everyone, with the role's backend key (e.g. "APPROVER")
      const res = await inviteMembers(all, selected.key);
      const results: InviteResult[] = res.data?.results ?? [];
      const failed = results.filter((r) => !r.id);
      const sent = results.length
        ? results.filter((r) => !!r.id).map((r) => r.email)
        : // no breakdown: trust the count, else assume all went
          (res.data?.invited ?? all.length) > 0
          ? all
          : [];

      if (sent.length) {
        handleSuccess(
          sent.length === 1 ? "Invite sent" : "Invites sent",
          sent.length === 1
            ? `We've emailed ${sent[0]}.`
            : `We've emailed ${sent.length} people.`,
        );
        onInvited();
      }

      if (!failed.length && sent.length) {
        reset();
        onClose();
        return;
      }

      // keep only the refused emails in the box, each with the backend's reason
      const reasons: Record<string, string> = {};
      for (const r of failed)
        reasons[r.email] = r.message?.trim() || "This email can't be invited.";
      const keep = failed.length ? failed.map((r) => r.email) : all;
      setEmails(keep);
      setDraft("");
      setRefused(reasons);
      const summary =
        failed.length === 1
          ? reasons[failed[0]!.email]!
          : sent.length
            ? `${failed.length} of ${all.length} invites weren't sent.`
            : res.message || "No invitations were sent";
      setError(summary);
      if (!sent.length)
        handleError(res.message || "No invitations were sent", summary);
    } catch (err) {
      // nothing was sent: keep what was typed, with why
      const reason = apiErrorMessage(err, "Couldn't send the invite");
      setEmails(all);
      setDraft("");
      setError(reason);
      handleError("Couldn't send the invite", reason);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      withCloseButton={false}
      centered
      size={669}
      radius={16}
      padding={0}
      classNames={{ content: styles.content, body: styles.body }}
      aria-labelledby="invite-title"
    >
      <div className={styles.header}>
        <div className={styles.heading}>
          <h2 id="invite-title">Invite teammates</h2>
          <p>They&apos;ll get an email to join {company} on Prune.</p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={close}
          aria-label="Close"
        >
          <Image src={closeIcon} alt="" width={24} height={24} />
        </button>
      </div>

      <div className={styles.field}>
        <label htmlFor="invite-emails">Email address</label>
        <div
          className={styles.emails}
          data-error={error || undefined}
          onClick={() => inputRef.current?.focus()}
        >
          {emails.map((email) => (
            <span
              key={email}
              className={styles.chip}
              data-external={
                (domain && domainOf(email) !== domain) || undefined
              }
              data-refused={refused[email] ? true : undefined}
              title={refused[email]}
            >
              <span>{email}</span>
              <button
                type="button"
                onClick={() => remove(email)}
                aria-label={`Remove ${email}`}
              >
                <Image src={chipClose} alt="" width={16} height={16} />
              </button>
            </span>
          ))}
          <input
            ref={inputRef}
            data-autofocus
            id="invite-emails"
            type="text"
            inputMode="email"
            autoComplete="off"
            value={draft}
            placeholder={emails.length ? "" : "name@company.com"}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onBlur={() => draft.trim() && commit(draft)}
            aria-describedby="invite-emails-hint"
          />
        </div>
        <p
          id="invite-emails-hint"
          className={styles.hint}
          data-error={error || undefined}
          role={error ? "alert" : undefined}
        >
          {error ??
            "Separate addresses with commas, or press Enter after each one."}
        </p>
        {refusedList.length > 1 && (
          <ul className={styles.refused}>
            {refusedList.map(([email, reason]) => (
              <li key={email}>
                <strong>{email}</strong>: {reason}
              </li>
            ))}
          </ul>
        )}
      </div>

      {external.length > 0 && (
        <div className={styles.warning} role="note">
          <Image src={warningIcon} alt="" width={24} height={24} />
          <p>
            {external.join(", ")} {external.length === 1 ? "isn't a" : "aren't"}{" "}
            {domain} {external.length === 1 ? "address" : "addresses"}. Only
            invite people you trust with your payments.
          </p>
        </div>
      )}

      <fieldset className={styles.field}>
        <legend>Role</legend>
        <div className={styles.roles} role="radiogroup">
          {ROLE_DEFS.map((r) => {
            const missing = !roles[r.key];
            return (
              <label
                key={r.key}
                className={styles.roleCard}
                data-disabled={missing || undefined}
              >
                <input
                  type="radio"
                  name="invite-role"
                  value={r.key}
                  checked={role === r.key}
                  disabled={missing}
                  onChange={() => setRole(r.key)}
                />
                {role === r.key ? (
                  <Image src={radioChecked} alt="" width={24} height={24} />
                ) : (
                  <span className={styles.radio} aria-hidden />
                )}
                <span className={styles.roleText}>
                  <strong>{r.title}</strong>
                  <span>
                    {missing
                      ? "Not set up for your business yet."
                      : roles[r.key]?.description || r.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className={styles.divider} />

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.cancel}
          onClick={close}
          disabled={sending}
        >
          Cancel
        </button>
        <button
          type="button"
          className={styles.submit}
          disabled={!canSend}
          onClick={send}
        >
          {sending && <Loader size={14} color="#344054" />}
          Send invite
        </button>
      </div>
    </Modal>
  );
}
