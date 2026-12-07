"use client";

import { useCallback, useEffect, useState } from "react";
import { Box, Flex, Skeleton, Stack, Text } from "@mantine/core";
import dayjs from "dayjs";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import useNotification from "@/lib/hooks/notification";
import { fetchPinStatus, PIN_LENGTH, pinErrorMessage, PinStatus } from "@/lib/transactionPin";
import { ResetPinForm, SetPinForm, usePinReset } from "@/ui/section/transaction-pin/PinForms";
import formStyles from "@/ui/section/transaction-pin/styles.module.scss";

/**
 * Settings → Transaction PIN. No PIN yet: set one. Otherwise: reset it with a
 * code emailed by POST /send-money/pin/reset/request.
 */
export default function TransactionPin() {
  const { handleSuccess } = useNotification();
  const [status, setStatus] = useState<PinStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    fetchPinStatus()
      .then(setStatus)
      .catch((err) => setLoadError(pinErrorMessage(err, "Couldn't check your PIN")));
  }, []);

  useEffect(load, [load]);

  // the API says no PIN exists yet: show "Set PIN" instead
  const showSet = useCallback(
    () => setStatus((s) => ({ lockedUntil: null, attemptsLeft: null, ...s, isSet: false })),
    []
  );
  const reset = usePinReset(showSet);

  const saved = (title: string, text: string) => (s: PinStatus) => {
    setStatus(s);
    reset.clear();
    handleSuccess(title, text);
  };

  const locked = !!status?.lockedUntil && dayjs(status.lockedUntil).isAfter(dayjs());

  let heading = "Transaction PIN";
  let description = `Your ${PIN_LENGTH}-digit PIN authorises every Send Money payment.`;
  let body: React.ReactNode;

  if (loadError) {
    body = (
      <Stack gap={16} align="flex-start">
        <p className={formStyles.message} data-tone="danger" role="alert">
          {loadError}
        </p>
        <SecondaryBtn text="Try again" action={load} size="sm" />
      </Stack>
    );
  } else if (!status) {
    body = (
      <Stack gap={12}>
        <Skeleton height={20} width="60%" />
        <Skeleton height={58} />
        <Skeleton height={58} />
      </Stack>
    );
  } else if (!status.isSet) {
    heading = "Set transaction PIN";
    description = `You haven't set a PIN yet. Create a ${PIN_LENGTH}-digit PIN to authorise payments.`;
    body = (
      <SetPinForm
        boxSize={52}
        onDone={saved("PIN set", "Your transaction PIN has been set")}
      />
    );
  } else if (reset.sent) {
    heading = "Reset transaction PIN";
    description = "Enter the code we emailed you and choose a new PIN.";
    body = (
      <Stack gap={16}>
        <ResetPinForm
          {...reset.sent}
          boxSize={52}
          onResend={reset.request}
          resending={reset.sending}
          onDone={saved("PIN reset", "Your transaction PIN has been changed")}
        />
        {reset.error && (
          <p className={formStyles.message} data-tone="danger" role="alert">
            {reset.error}
          </p>
        )}
        <Flex justify="center">
          <button type="button" className={formStyles.link} onClick={reset.clear}>
            Cancel
          </button>
        </Flex>
      </Stack>
    );
  } else {
    heading = "Reset transaction PIN";
    description =
      "Forgot your PIN or want a new one? We'll email you a code to set a new PIN.";
    body = (
      <Stack gap={16} align="flex-start">
        <p className={formStyles.message} data-tone={locked ? "danger" : "success"}>
          {locked
            ? `Your PIN is locked after too many wrong attempts until ${dayjs(status.lockedUntil).format("h:mm A, D MMM")}. Reset it to unlock.`
            : "Your transaction PIN is set."}
        </p>
        {reset.error && (
          <p className={formStyles.message} data-tone="danger" role="alert">
            {reset.error}
          </p>
        )}
        <PrimaryBtn
          text="Reset PIN"
          action={reset.request}
          loading={reset.sending}
          size="sm"
        />
      </Stack>
    );
  }

  return (
    <Box mt={30} maw={460}>
      <Text fz={18} fw={600} c="var(--prune-text-gray-800)">
        {heading}
      </Text>
      <Text fz={12} className="grey-400" mb={24}>
        {description}
      </Text>
      {body}
    </Box>
  );
}
