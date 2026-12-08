"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import { OtpInput } from "@/ui/components/OtpInput";
import {
  PIN_LENGTH,
  PinStatus,
  RESET_CODE_LENGTH,
  isPinFieldError,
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

type PinStep = "pin" | "confirm";

/**
 * The new PIN, then its confirmation: one at a time. A full PIN moves on to
 * "Confirm PIN" (after a moment, so the last digit is seen); "Change PIN" goes back.
 */
function useNewPin() {
  const [pin, setPinValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [step, setStep] = useState<PinStep>("pin");
  const [direction, setDirection] = useState<"forward" | "back">("forward");

  const toConfirm = useCallback(() => {
    setDirection("forward");
    setStep("confirm");
  }, []);

  // a full PIN: slide on to the confirmation
  useEffect(() => {
    if (step !== "pin" || pin.length !== PIN_LENGTH) return;
    const t = setTimeout(toConfirm, 250);
    return () => clearTimeout(t);
  }, [pin, step, toConfirm]);

  return {
    pin,
    confirm,
    step,
    direction,
    /** both entered and the same */
    ready: pin.length === PIN_LENGTH && pin === confirm,
    setPin: setPinValue,
    setConfirm,
    toConfirm,
    /** back to an empty "New PIN" ("Change PIN", or after the API refused the PIN) */
    back: () => {
      setDirection("back");
      setStep("pin");
      setPinValue("");
      setConfirm("");
    },
  };
}

type NewPin = ReturnType<typeof useNewPin>;

/** "New PIN", then "Confirm PIN" in its place; shared by setting and resetting. */
function NewPinFields({
  state,
  onEdit,
  boxSize,
  autoFocus,
  pinError,
}: {
  state: NewPin;
  /** a digit typed, so the parent can clear its error */
  onEdit?: () => void;
  boxSize?: number;
  autoFocus?: boolean;
  /** why the API refused the PIN, e.g. "PIN is too easy to guess…": shown at "New PIN" */
  pinError?: string | null;
}) {
  const { pin, confirm, step, direction } = state;
  const mismatch = confirm.length === PIN_LENGTH && pin !== confirm;
  // the input reports "" when a step remounts: only a typed digit clears the error
  const edited = (v: string) => {
    if (v) onEdit?.();
  };
  return (
    // keyed by step: each step mounts fresh, which plays the slide and focuses its first box
    <div key={step} className={styles.step} data-direction={direction}>
      {step === "pin" ? (
        <>
          <Field label="New PIN">
            <OtpInput
              length={PIN_LENGTH}
              value={pin}
              onChange={(v) => {
                state.setPin(v);
                edited(v);
              }}
              boxSize={boxSize}
              error={!!pinError}
              autoFocus={autoFocus || direction === "back"}
              aria-label="New PIN"
              className={styles.pin}
            />
          </Field>
          {pinError ? (
            <p className={styles.fieldError} role="alert">
              {pinError}
            </p>
          ) : (
            <p className={styles.hint}>
              Use {PIN_LENGTH} digits. Avoid repeated or consecutive digits like 111111 or 123456.
            </p>
          )}
        </>
      ) : (
        <Field label="Confirm PIN">
          <OtpInput
            length={PIN_LENGTH}
            value={confirm}
            onChange={(v) => {
              state.setConfirm(v);
              edited(v);
            }}
            boxSize={boxSize}
            error={mismatch}
            autoFocus
            aria-label="Confirm PIN"
            className={styles.pin}
          />
          {mismatch ? (
            <p className={styles.fieldError}>The PINs don&apos;t match. Try again or change your PIN.</p>
          ) : (
            <p className={styles.hint}>Enter the same {PIN_LENGTH} digits again.</p>
          )}
          <p className={styles.resend}>
            <button type="button" className={styles.link} onClick={state.back}>
              ← Change PIN
            </button>
          </p>
        </Field>
      )}
    </div>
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
  const newPin = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const onFirstStep = newPin.step === "pin";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (onFirstStep) {
      if (newPin.pin.length === PIN_LENGTH) newPin.toConfirm();
      return;
    }
    if (!newPin.ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      onDone(await setTransactionPin(newPin.pin));
    } catch (err) {
      // e.g. "PIN is too easy to guess - avoid repeated or consecutive digits"
      setError(pinErrorMessage(err, "Couldn't set your PIN"));
      newPin.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      {/* the API's reason sits under the New PIN boxes it sends the user back to */}
      <NewPinFields
        state={newPin}
        onEdit={() => setError(null)}
        boxSize={boxSize}
        autoFocus
        pinError={error}
      />
      <button
        type="submit"
        className={styles.submit}
        disabled={saving || (onFirstStep ? newPin.pin.length !== PIN_LENGTH : !newPin.ready)}
      >
        {saving ? "Setting PIN…" : onFirstStep ? "Continue" : submitText}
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
  const newPin = useNewPin();
  const [error, setError] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);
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
  const onFirstStep = newPin.step === "pin";
  const ready = otp.length === RESET_CODE_LENGTH && newPin.ready && !expired;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (onFirstStep) {
      if (newPin.pin.length === PIN_LENGTH) newPin.toConfirm();
      return;
    }
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      onDone(await resetTransactionPin(otp, newPin.pin));
    } catch (err) {
      const message = pinErrorMessage(err, "Couldn't reset your PIN");
      if (isPinFieldError(err)) {
        // the new PIN was refused: back to "New PIN" with the reason under it
        setPinError(message);
        newPin.back();
      } else {
        setError(message);
      }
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
        state={newPin}
        onEdit={() => {
          setError(null);
          setPinError(null);
        }}
        boxSize={boxSize}
        pinError={pinError}
      />

      {error && (
        <p className={styles.message} data-tone="danger" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className={styles.submit}
        disabled={saving || (onFirstStep ? newPin.pin.length !== PIN_LENGTH : !ready)}
      >
        {saving ? "Resetting PIN…" : onFirstStep ? "Continue" : "Reset PIN"}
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
