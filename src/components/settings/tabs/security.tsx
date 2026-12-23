"use client";

import Image from "next/image";
import dayjs from "dayjs";
import { Modal, Switch } from "@mantine/core";
import { useEffect, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import pwLockIcon from "@/assets/icons/settings/pw-lock.svg";
import pinKeyIcon from "@/assets/icons/settings/pin-key.svg";
import shieldIcon from "@/assets/icons/settings/shield.svg";
import monitorIcon from "@/assets/icons/settings/monitor.svg";
import { Section } from "@/components/settings/account/parts";
import PasswordResetForm from "@/components/settings/forms/PasswordResetForm";
import ChangeAuthenticator from "@/components/settings/forms/ChangeAuthenticator";
import { fetchTwoFactorStatus, TwoFactorStatus } from "@/lib/api/settings";
import { fetchMe } from "@/lib/api/team";
import type { UserData } from "@/lib/hooks/admins";
import TransactionPin from "@/components/settings/tabs/pin";
import useNotification from "@/lib/hooks/notification";
import User from "@/lib/store/user";
import { fetchPinStatus, PinStatus } from "@/lib/transactionPin";
import { SAMPLE_SESSION_LIST, SAMPLE_SESSIONS } from "@/lib/data/settings/sample";

function Item({
  icon,
  title,
  caption,
  action,
}: {
  icon?: string;
  title: string;
  caption: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.item}>
      <div className={styles.itemMain}>
        {icon && (
          <span className={styles.itemIcon}>
            <Image src={icon} alt="" width={16} height={16} />
          </span>
        )}
        <div className={styles.itemText}>
          <strong>{title}</strong>
          <span>{caption}</span>
        </div>
      </div>
      {action}
    </div>
  );
}

function pinCaption(status: PinStatus | null | undefined) {
  if (status === undefined) return "Checking…";
  if (status === null) return "Couldn't check your PIN";
  if (!status.isSet) return "Not set yet";
  if (status.lockedUntil && dayjs(status.lockedUntil).isAfter(dayjs()))
    return `Locked until ${dayjs(status.lockedUntil).format("h:mm A, D MMM")}`;
  return "Set";
}

/**
 * Settings → Security (Figma 16473:191993). Password and transaction PIN open
 * their forms in a modal; the PIN keeps its own flow (components/settings/tabs/pin).
 * Sign-in sessions and the team 2-step rule are SAMPLE until their endpoints land.
 */
export default function Security({ open: initial }: { open?: "password" | "pin" | null }) {
  const { user, setUser } = User();
  const { handleInfo } = useNotification();
  const [modal, setModal] = useState<"password" | "pin" | null>(initial ?? null);
  const [pin, setPin] = useState<PinStatus | null | undefined>(undefined);
  const [twoFactor, setTwoFactor] = useState<TwoFactorStatus | null>(null);
  const [changingApp, setChangingApp] = useState(false);

  const loadPin = () =>
    fetchPinStatus()
      .then(setPin)
      .catch(() => setPin(null));

  useEffect(() => {
    loadPin();
    // GET /v1/auth/2fa; until it answers (or if it fails) /auth/me's twoFactorEnabled is used
    fetchTwoFactorStatus()
      .then(setTwoFactor)
      .catch(() => {});
  }, []);

  const closeModal = () => {
    // the PIN may have been set or reset in the modal
    if (modal === "pin") loadPin();
    setModal(null);
  };

  const isAdmin = (user?.roles ?? []).some((r) => r.toLowerCase() === "admin");
  const twoFactorOn = twoFactor ? twoFactor.enabled : !!user?.twoFactorEnabled;
  const enabledAt = twoFactor?.enabledAt && dayjs(twoFactor.enabledAt).isValid() ? dayjs(twoFactor.enabledAt) : null;
  const backupLeft = twoFactor?.backupCodesRemaining;
  const twoFactorCaption = !twoFactorOn
    ? "Turned off"
    : [
        enabledAt ? `Turned on ${enabledAt.format("D MMM YYYY")}` : "Turned on",
        typeof backupLeft === "number" ? `${backupLeft} backup ${backupLeft === 1 ? "code" : "codes"} left` : null,
      ]
        .filter(Boolean)
        .join(" · ");

  return (
    <div className={styles.panel}>
      <Section title="Password and PIN" description="At least 8 characters, with a number and a symbol">
        <Item
          icon={pwLockIcon}
          title="Password"
          caption={
            user?.passwordChangedAt && dayjs(user.passwordChangedAt).isValid()
              ? `Last changed ${dayjs(user.passwordChangedAt).format("D MMM YYYY")}`
              : "Used to sign in to Prune"
          }
          action={
            <button type="button" className={styles.action} onClick={() => setModal("password")}>
              Change
            </button>
          }
        />
        <Item
          icon={pinKeyIcon}
          title="Transaction PIN"
          caption={pinCaption(pin)}
          action={
            <button type="button" className={styles.action} onClick={() => setModal("pin")}>
              {pin && !pin.isSet ? "Set PIN" : "Change"}
            </button>
          }
        />
      </Section>

      <Section title="2-FA Security" description="A code from your authenticator app each time you sign in.">
        <div className={styles.itemCard}>
          <Item
            icon={shieldIcon}
            title="Authenticator"
            caption={twoFactorCaption}
            action={
              twoFactorOn ? (
                <button type="button" className={styles.action} onClick={() => setChangingApp(true)}>
                  Change
                </button>
              ) : undefined
            }
          />
          <hr />
          <div className={styles.item}>
            <div className={styles.itemMain}>
              <div className={styles.itemText} data-gap="10">
                <strong>Require two-step sign-in for everyone</strong>
                <span>Teammates set it up when they join. Only Admins can change this.</span>
              </div>
            </div>
            <Switch
              aria-label="Require two-step sign-in for everyone"
              checked
              onChange={() =>
                handleInfo(
                  isAdmin ? "Coming soon" : "Admins only",
                  isAdmin
                    ? "Changing this will work once its endpoint is connected."
                    : "Only Admins can change this setting."
                )
              }
              color="var(--prune-primary-600)"
              styles={{
                track: { width: 40, minWidth: 40, height: 24, cursor: "pointer" },
                thumb: { width: 20, height: 20, insetInlineStart: "calc(100% - 22px)" },
              }}
            />
          </div>
        </div>
      </Section>

      <Section title="Where you're signed in" description="Sign out of anything you don't recognise.">
        <div className={`${styles.card} ${styles.sessions}`}>
          {SAMPLE_SESSIONS && <p className={styles.sampleNote}>Sample data: your sessions will load here.</p>}
          <div className={styles.list}>
            {SAMPLE_SESSION_LIST.map((s) => (
              <Item
                key={s.id}
                icon={monitorIcon}
                title={s.device}
                caption={s.location}
                action={
                  s.current ? (
                    <span className={styles.current}>This device</span>
                  ) : (
                    <button
                      type="button"
                      className={styles.action}
                      onClick={() => handleInfo("Coming soon", "Signing out other devices will work once its endpoint is connected.")}
                    >
                      Sign out
                    </button>
                  )
                }
              />
            ))}
          </div>
        </div>
      </Section>

      <ChangeAuthenticator
        opened={changingApp}
        onClose={() => setChangingApp(false)}
        onChanged={(status) => {
          setTwoFactor(status);
          const current = User.getState().user;
          if (current) setUser({ ...current, twoFactorEnabled: status.enabled });
        }}
      />

      <Modal
        opened={modal !== null}
        onClose={closeModal}
        centered
        radius={16}
        size={modal === "password" ? 480 : 520}
        title={modal === "password" ? "Change password" : "Transaction PIN"}
        styles={{ title: { fontSize: 18, fontWeight: 600, color: "var(--prune-text-gray-800)" } }}
      >
        {modal === "password" && (
          <PasswordResetForm
            email={user?.email ?? ""}
            onCancel={closeModal}
            onDone={() => {
              closeModal();
              // picks up the new passwordChangedAt for "Last changed …"
              fetchMe()
                .then((me) => {
                  const current = User.getState().user;
                  if (me && current) setUser({ ...current, ...(me as Partial<UserData>) });
                })
                .catch(() => {});
            }}
          />
        )}
        {modal === "pin" && <TransactionPin />}
      </Modal>
    </div>
  );
}
