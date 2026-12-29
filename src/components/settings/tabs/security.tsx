"use client";

import Image from "next/image";
import dayjs from "dayjs";
import { Modal } from "@mantine/core";
import { useEffect, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import pwLockIcon from "@/assets/icons/settings/pw-lock.svg";
import pinKeyIcon from "@/assets/icons/settings/pin-key.svg";
import shieldIcon from "@/assets/icons/settings/shield.svg";
import { Section } from "@/components/settings/account/parts";
import ChangePasswordForm from "@/components/settings/forms/ChangePasswordForm";
import ChangeAuthenticator from "@/components/settings/forms/ChangeAuthenticator";
import SignedInDevices from "@/components/settings/account/SignedInDevices";
import { fetchTwoFactorStatus, TwoFactorStatus } from "@/lib/api/settings";
import { fetchMe } from "@/lib/api/team";
import type { UserData } from "@/lib/hooks/admins";
import TransactionPin from "@/components/settings/tabs/pin";
import User from "@/lib/store/user";
import { fetchPinStatus, PinStatus } from "@/lib/transactionPin";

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
 * The team 2-step rule in the design waits for its endpoint.
 */
export default function Security({ open: initial }: { open?: "password" | "pin" | null }) {
  const { user, setUser } = User();
  const [modal, setModal] = useState<"password" | "pin" | null>(initial ?? null);
  const [pin, setPin] = useState<PinStatus | null | undefined>(undefined);
  const [twoFactor, setTwoFactor] = useState<TwoFactorStatus | null>(null);
  const [changingApp, setChangingApp] = useState(false);
  // the PIN modal's title follows its step ("Set transaction PIN", "Reset transaction PIN")
  const [pinTitle, setPinTitle] = useState("Transaction PIN");
  // bumped after a password change, which signs the other devices out
  const [sessionsKey, setSessionsKey] = useState(0);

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
        </div>
      </Section>

      <SignedInDevices key={sessionsKey} />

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
        size={480}
        title={modal === "password" ? "Change password" : pinTitle}
        styles={{ title: { fontSize: 18, fontWeight: 600, color: "var(--prune-text-gray-800)" } }}
      >
        {modal === "password" && (
          <ChangePasswordForm
            onCancel={closeModal}
            onDone={() => {
              closeModal();
              setSessionsKey((k) => k + 1);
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
        {modal === "pin" && <TransactionPin onHeading={setPinTitle} onClose={closeModal} />}
      </Modal>
    </div>
  );
}
