"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader, Modal, UnstyledButton } from "@mantine/core";
import dayjs from "dayjs";
import { OtpInput } from "@/ui/components/OtpInput";
import { fetchPinStatus, PIN_LENGTH, pinErrorMessage, PinStatus } from "@/lib/transactionPin";
import { ResetPinForm, SetPinForm, usePinReset } from "@/ui/section/transaction-pin/PinForms";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Authorise Transaction (16007:183199)
// The design shows six PIN boxes (its subtitle says "5-digit"); the boxes win.
export { PIN_LENGTH };

/** enter: type the PIN · set: no PIN yet · reset: forgot it, code emailed */
type View = "enter" | "set" | "reset";

const TITLES: Record<View, string> = {
  enter: "Authorise Transaction",
  set: "Set Transaction PIN",
  reset: "Reset Transaction PIN",
};

export default function AuthorizeModal({
  opened,
  onClose,
  onAuthorize,
  loading,
}: {
  opened: boolean;
  onClose: () => void;
  /** called with the entered PIN; the PIN check API goes here once available */
  onAuthorize: (pin: string) => void;
  loading?: boolean;
}) {
  const [pin, setPin] = useState("");
  const [view, setView] = useState<View>("enter");
  // shown above the PIN boxes after setting or resetting it
  const [notice, setNotice] = useState<string | null>(null);
  // GET /send-money/pin each time it opens: is a PIN set, is it locked?
  const [status, setStatus] = useState<PinStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const showSet = useCallback(() => {
    setNotice(null);
    setView("set");
  }, []);
  const reset = usePinReset(showSet);
  const clearReset = reset.clear;

  useEffect(() => {
    if (!opened) return;
    let cancelled = false;
    setPin("");
    setView("enter");
    setNotice(null);
    setStatus(null);
    setStatusError(null);
    clearReset();
    fetchPinStatus()
      .then((s) => {
        if (cancelled) return;
        setStatus(s);
        // no PIN yet: go straight to setting one
        if (!s.isSet) setView("set");
      })
      .catch((err) => !cancelled && setStatusError(pinErrorMessage(err, "Couldn't check your PIN")));
    return () => {
      cancelled = true;
    };
  }, [opened, clearReset]);

  // a code was emailed: show the reset form
  useEffect(() => {
    if (reset.sent) setView("reset");
  }, [reset.sent]);

  const pinSaved = (message: string) => (s: PinStatus) => {
    setStatus(s);
    setPin("");
    clearReset();
    setNotice(message);
    setView("enter");
  };

  const locked = !!status?.lockedUntil && dayjs(status.lockedUntil).isAfter(dayjs());
  const canEnter = !!status?.isSet && !locked;
  const complete = pin.length === PIN_LENGTH;

  const subtitle =
    view === "set"
      ? `Create a ${PIN_LENGTH}-digit PIN. You'll use it to authorise every payment.`
      : view === "reset"
        ? "Enter the code we emailed you and choose a new PIN"
        : `Enter your ${PIN_LENGTH}-digit authorisation PIN`;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={521}
      radius={16}
      padding={0}
      withCloseButton={false}
      aria-labelledby="authorise-title"
      classNames={{ content: styles.bankModal, body: `${styles.bankBody} ${styles.authBody}` }}
    >
      <div className={styles.authForm}>
        <div className={styles.bankHeader}>
          <div className={styles.bankHeading}>
            <h2 id="authorise-title" className={styles.bankTitle}>{TITLES[view]}</h2>
            <p className={styles.authSub}>{subtitle}</p>
          </div>
          <UnstyledButton className={styles.bankClose} onClick={onClose} aria-label="Close">
            <Icon name="cancel" />
          </UnstyledButton>
        </div>

        {view === "set" ? (
          <SetPinForm
            submitText="Set PIN and continue"
            onDone={pinSaved("Your PIN is set. Enter it to authorise this transaction.")}
          />
        ) : view === "reset" && reset.sent ? (
          <>
            <ResetPinForm
              {...reset.sent}
              onResend={reset.request}
              resending={reset.sending}
              onDone={pinSaved("Your PIN has been reset. Enter the new PIN to authorise.")}
            />
            {reset.error && (
              <p className={styles.authMessage} data-tone="danger" role="alert">{reset.error}</p>
            )}
            <p className={styles.authFoot}>
              <button
                type="button"
                className={styles.authLink}
                onClick={() => {
                  clearReset();
                  setView("enter");
                }}
              >
                Back to authorise
              </button>
            </p>
          </>
        ) : (
          <form
            className={styles.authForm}
            onSubmit={(e) => {
              e.preventDefault();
              if (canEnter && complete && !loading) onAuthorize(pin);
            }}
          >
            {!status && !statusError ? (
              <div className={styles.authState}>
                <Loader size="sm" color="#97ad05" />
              </div>
            ) : statusError ? (
              <p className={styles.authMessage} data-tone="danger" role="alert">{statusError}</p>
            ) : locked ? (
              <p className={styles.authMessage} data-tone="danger" role="alert">
                Too many wrong attempts. Your PIN is locked until{" "}
                {dayjs(status!.lockedUntil).format("h:mm A")}. You can reset it below.
              </p>
            ) : (
              <>
                {notice && (
                  <p className={styles.authMessage} data-tone="success" role="status">{notice}</p>
                )}
                <OtpInput
                  length={PIN_LENGTH}
                  value={pin}
                  onChange={setPin}
                  autoFocus
                  aria-label="Authorisation PIN"
                  className={styles.authPin}
                />
                {status!.attemptsLeft != null && status!.attemptsLeft <= 3 && (
                  <p className={styles.authMessage} data-tone="warning">
                    {status!.attemptsLeft} attempt{status!.attemptsLeft === 1 ? "" : "s"} left before
                    your PIN is locked
                  </p>
                )}
              </>
            )}

            <button
              type="submit"
              className={`${styles.payBtn} ${styles.authBtn}`}
              disabled={!canEnter || !complete || loading}
            >
              {loading ? "Authorising…" : "Authorise"}
            </button>

            {status?.isSet && (
              <div className={styles.authFootWrap}>
                {reset.error && (
                  <p className={styles.authMessage} data-tone="danger" role="alert">{reset.error}</p>
                )}
                <p className={styles.authFoot}>
                  Forgot your PIN?{" "}
                  <button
                    type="button"
                    className={styles.authLink}
                    onClick={reset.request}
                    disabled={reset.sending}
                  >
                    {reset.sending ? "Sending code…" : "Reset PIN"}
                  </button>
                </p>
              </div>
            )}
          </form>
        )}
      </div>
    </Modal>
  );
}
