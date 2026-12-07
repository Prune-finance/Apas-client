"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import { OtpInput } from "@/ui/components/OtpInput";
import {
  PIN_LENGTH,
  PinStatus,
  RESET_CODE_LENGTH,
  pinErrorMessage,
  requestPinReset,
  resetTransactionPin,
  setTransactionPin,
} from "@/lib/transactionPin";
import styles from "./styles.module.scss";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
    </div>
  );
}

/** "New PIN" + "Confirm PIN", shared by setting and resetting. */
function NewPinFields({
  pin,
  confirm,
  onPin,
  onConfirm,
  boxSize,
  autoFocus,
}: {
  pin: string;
  confirm: string;
  onPin: (v: string) => void;
  onConfirm: (v: string) => void;
  boxSize?: number;
  autoFocus?: boolean;
}) {
  const mismatch = confirm.length === PIN_LENGTH && pin !== confirm;
  return (
    <>
      <Field label="New PIN">
        <OtpInput
          length={PIN_LENGTH}
          value={pin}
          onChange={onPin}
          boxSize={boxSize}
          autoFocus={autoFocus}
          aria-label="New PIN"
          className={styles.pin}
        />
      </Field>
      <Field label="Confirm PIN">
        <OtpInput
          length={PIN_LENGTH}
          value={confirm}
          onChange={onConfirm}
          boxSize={boxSize}
          error={mismatch}
          aria-label="Confirm PIN"
          className={styles.pin}
        />
        {mismatch && <p className={styles.fieldError}>The PINs don&apos;t match</p>}
      </Field>
      <p className={styles.hint}>
        Use {PIN_LENGTH} digits. Avoid repeated or consecutive digits like 111111 or 123456.
      </p>
    </>
  );
}

/** POST /send-money/pin: a user without a PIN sets one. */
export function SetPinForm({
  onDone,
  submitText = "Set PIN",
  boxSize,
}: {
  onDone: (status: PinStatus) => void;
  submitText?: string;
  boxSize?: number;
}) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ready = pin.length === PIN_LENGTH && pin === confirm;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      onDone(await setTransactionPin(pin));
    } catch (err) {
      // e.g. "PIN is too easy to guess - avoid repeated or consecutive digits"
      setError(pinErrorMessage(err, "Couldn't set your PIN"));
      setPin("");
      setConfirm("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <NewPinFields
        pin={pin}
        confirm={confirm}
        onPin={(v) => {
          setPin(v);
          setError(null);
        }}
        onConfirm={setConfirm}
        boxSize={boxSize}
        autoFocus
      />
      {error && (
        <p className={styles.message} data-tone="danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={styles.submit} disabled={!ready || saving}>
        {saving ? "Setting PIN…" : submitText}
      </button>
    </form>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * POST /send-money/pin/reset: the code emailed by /pin/reset/request plus the
 * new PIN. `sentAt` changes on every (re)send, which restarts the countdown.
 */
export function ResetPinForm({
  email,
  expiresInSeconds,
  sentAt,
  onResend,
  resending,
  onDone,
  boxSize,
}: {
  email: string;
  expiresInSeconds: number;
  sentAt: number;
  onResend: () => void;
  resending?: boolean;
  onDone: (status: PinStatus) => void;
  boxSize?: number;
}) {
  const [otp, setOtp] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [left, setLeft] = useState(expiresInSeconds);

  // a new code: clear the old one and restart the countdown
  useEffect(() => {
    setOtp("");
    setError(null);
    setLeft(expiresInSeconds);
    if (!expiresInSeconds) return;
    const timer = setInterval(() => {
      const remaining = expiresInSeconds - Math.floor((Date.now() - sentAt) / 1000);
      setLeft(Math.max(remaining, 0));
      if (remaining <= 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [sentAt, expiresInSeconds]);

  const expired = !!expiresInSeconds && left === 0;
  const ready =
    otp.length === RESET_CODE_LENGTH && pin.length === PIN_LENGTH && pin === confirm && !expired;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      onDone(await resetTransactionPin(otp, pin));
    } catch (err) {
      setError(pinErrorMessage(err, "Couldn't reset your PIN"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <p className={styles.message}>
        We&apos;ve emailed a {RESET_CODE_LENGTH}-digit code to <strong>{email || "your email"}</strong>.{" "}
        {expiresInSeconds > 0 &&
          (expired ? "The code has expired." : `It expires in ${clock(left)}.`)}
      </p>

      <Field label="Code from your email">
        <OtpInput
          length={RESET_CODE_LENGTH}
          value={otp}
          onChange={(v) => {
            setOtp(v);
            setError(null);
          }}
          mask={false}
          boxSize={boxSize}
          autoFocus
          aria-label="Reset code"
          className={styles.pin}
        />
        <p className={styles.resend}>
          Didn&apos;t get it?{" "}
          <button type="button" className={styles.link} onClick={onResend} disabled={resending}>
            {resending ? "Sending…" : "Resend code"}
          </button>
        </p>
      </Field>

      <NewPinFields
        pin={pin}
        confirm={confirm}
        onPin={(v) => {
          setPin(v);
          setError(null);
        }}
        onConfirm={setConfirm}
        boxSize={boxSize}
      />

      {error && (
        <p className={styles.message} data-tone="danger" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className={styles.submit} disabled={!ready || saving}>
        {saving ? "Resetting PIN…" : "Reset PIN"}
      </button>
    </form>
  );
}

export type SentResetCode = { email: string; expiresInSeconds: number; sentAt: number };

/**
 * Asks for a reset code (POST /send-money/pin/reset/request). `onNotSet` runs
 * when the API says there is no PIN yet, so the caller can show "Set PIN".
 */
export function usePinReset(onNotSet: () => void) {
  const [sent, setSent] = useState<SentResetCode | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const request = useCallback(async () => {
    setSending(true);
    setError(null);
    try {
      const res = await requestPinReset();
      if (res.kind === "notSet") {
        setSent(null);
        onNotSet();
      } else {
        setSent({ email: res.email, expiresInSeconds: res.expiresInSeconds, sentAt: Date.now() });
      }
    } catch (err) {
      setError(pinErrorMessage(err, "Couldn't send the reset code"));
    } finally {
      setSending(false);
    }
  }, [onNotSet]);

  const clear = useCallback(() => {
    setSent(null);
    setError(null);
  }, []);

  return { sent, sending, error, request, clear };
}
