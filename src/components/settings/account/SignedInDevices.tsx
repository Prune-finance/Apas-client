"use client";

import Image from "next/image";
import dayjs from "dayjs";
import { Skeleton } from "@mantine/core";
import { IconDeviceMobile, IconDeviceTablet } from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import monitorIcon from "@/assets/icons/settings/monitor.svg";
import { Section } from "@/components/settings/account/parts";
import { SecondaryBtn } from "@/ui/components/Buttons";
import { apiErrorMessage } from "@/lib/api/errors";
import { fetchSessions, signOutSession, SignedInSession } from "@/lib/api/settings";
import useNotification from "@/lib/hooks/notification";

function DeviceIcon({ type }: { type?: string }) {
  const t = type?.toUpperCase();
  if (t === "MOBILE") return <IconDeviceMobile size={16} stroke={2} color="#344054" />;
  if (t === "TABLET") return <IconDeviceTablet size={16} stroke={2} color="#344054" />;
  return <Image src={monitorIcon} alt="" width={16} height={16} />;
}

/** "Active today, 10:42 AM" / "Active 7 Dec 2026, 10:42 AM" */
function activeText(at?: string | null) {
  const d = at ? dayjs(at) : null;
  if (!d?.isValid()) return null;
  return `Active ${d.isSame(dayjs(), "day") ? "today" : d.format("D MMM YYYY")}, ${d.format("h:mm A")}`;
}

/** The line under the device name: the API sends an IP address where the design shows a place. */
function caption(s: SignedInSession) {
  return [s.current ? "This device" : activeText(s.lastActiveAt ?? s.signedInAt), s.ipAddress]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Settings → Security → "Where you're signed in" (Figma 16473:192232):
 * GET /v1/auth/sessions, this device first; DELETE /v1/auth/sessions/:id
 * signs another device out.
 */
export default function SignedInDevices() {
  const [sessions, setSessions] = useState<SignedInSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState<string | null>(null);
  const { handleError, handleSuccess } = useNotification();

  const load = useCallback(() => {
    setError(null);
    fetchSessions()
      .then((list) => setSessions([...list].sort((a, b) => Number(b.current) - Number(a.current))))
      .catch((err) => setError(apiErrorMessage(err, "We couldn't load where you're signed in")));
  }, []);

  useEffect(load, [load]);

  const signOut = async (s: SignedInSession) => {
    setSigningOut(s.id);
    try {
      await signOutSession(s.id);
      setSessions((list) => list?.filter((x) => x.id !== s.id) ?? null);
      handleSuccess("Device signed out", `${s.device?.name || "That device"} has been signed out.`);
    } catch (err) {
      handleError("Couldn't sign out", apiErrorMessage(err, "We couldn't sign that device out. Try again."));
    } finally {
      setSigningOut(null);
    }
  };

  let body: React.ReactNode;
  if (error) {
    body = (
      <>
        <p className={styles.hint}>{error}</p>
        <SecondaryBtn text="Try again" action={load} size="sm" style={{ alignSelf: "flex-start" }} />
      </>
    );
  } else if (!sessions) {
    body = (
      <div className={styles.list} aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className={styles.item}>
            <div className={styles.itemMain}>
              <Skeleton circle height={32} />
              <div className={styles.itemText}>
                <Skeleton height={14} width={140} />
                <Skeleton height={12} width={100} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  } else if (!sessions.length) {
    body = <p className={styles.hint}>No signed-in devices to show.</p>;
  } else {
    body = (
      <ul className={styles.list}>
        {sessions.map((s) => (
          <li key={s.id} className={styles.item}>
            <div className={styles.itemMain}>
              <span className={styles.itemIcon}>
                <DeviceIcon type={s.device?.type} />
              </span>
              <div className={styles.itemText}>
                <strong>{s.device?.name || [s.device?.browser, s.device?.system].filter(Boolean).join(" on ") || "Unknown device"}</strong>
                <span>{caption(s)}</span>
              </div>
            </div>
            {!s.current && (
              <button
                type="button"
                className={styles.action}
                onClick={() => signOut(s)}
                disabled={signingOut !== null}
                aria-label={`Sign out ${s.device?.name || "this device"}`}
              >
                {signingOut === s.id ? "Signing out…" : "Sign out"}
              </button>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Section title="Where you're signed in" description="Sign out of anything you don't recognise.">
      <div className={`${styles.card} ${styles.sessions}`} role={error ? "alert" : undefined}>
        {body}
      </div>
    </Section>
  );
}
