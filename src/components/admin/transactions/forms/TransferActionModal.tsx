"use client";

import { useEffect, useState } from "react";
import { Modal, Stack, Text } from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { useForm } from "@mantine/form";
import { IconCalendarMonth } from "@tabler/icons-react";
import { closeButtonProps } from "@/components/admin/businesses/id/tabs/utils";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import {
  NumberInputWithInsideLabel,
  TextareaWithInsideLabel,
  TextInputWithInsideLabel,
} from "@/ui/components/InputWithLabel";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import {
  AdminTransfer,
  AdminTransferRow,
  approveTransferPayout,
  markTransferReceived,
  markTransferRefunded,
  recheckTransferPayment,
  rejectTransfer,
  retryTransferPayout,
} from "@/lib/api/admin-send-money";
import { ACTION_LABEL, lastPayout, TransferAction } from "@/lib/data/admin/customerTransfers";
import { money2 } from "@/lib/data/transactions/transferDetails";
import styles from "@/components/admin/transactions/styles/customerTransfers.module.scss";

type Values = {
  amount: number | string;
  at: Date | null;
  senderName: string;
  senderBank: string;
  reference: string;
  note: string;
  reason: string;
};

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

/** What each action asks for, under its title */
const INTRO: Record<TransferAction, string> = {
  markReceived: "Record a payment you can see on the collection account's statement.",
  recheck: "We'll ask the collection provider for any payment into this transfer's account.",
  approve: "The documents and payment are checked: the payout goes to the beneficiary.",
  retry: "Send the failed payout to the beneficiary again.",
  reject: "The transfer stops and the customer is told why.",
  refund: "Record the money sent back to the customer.",
};

const CONFIRM: Record<TransferAction, string> = {
  markReceived: "Mark as received",
  recheck: "Recheck payment",
  approve: "Approve payout",
  retry: "Retry payout",
  reject: "Reject transfer",
  refund: "Mark as refunded",
};

/**
 * The form for one action on a transfer, then the call. The API's message is
 * shown (a short payment or "no new payment" as information, not success) and
 * the transfer as it now is goes to `onDone`.
 */
export default function TransferActionModal({
  action,
  transfer,
  onClose,
  onDone,
}: {
  action: TransferAction | null;
  transfer: AdminTransferRow | AdminTransfer | null;
  onClose: () => void;
  onDone: (updated: AdminTransfer | undefined) => void;
}) {
  const { handleError, handleSuccess, handleInfo } = useNotification();
  const [sending, setSending] = useState(false);
  const currency = transfer?.sourceCurrency ?? "";
  const owed = num((transfer as AdminTransfer | null)?.figures && typeof (transfer as AdminTransfer).figures === "object"
    ? ((transfer as AdminTransfer).figures as Record<string, unknown>).totalDebit
    : (transfer as AdminTransferRow | null)?.totalDebit);
  const received = num(transfer?.amountReceived);

  const form = useForm<Values>({
    initialValues: { amount: "", at: new Date(), senderName: "", senderBank: "", reference: "", note: "", reason: "" },
    validate: {
      amount: (v) =>
        (action === "markReceived" || action === "refund") && !(Number(v) > 0) ? "Enter an amount more than 0" : null,
      at: (v) => ((action === "markReceived" || action === "refund") && !v ? "Pick the date and time" : null),
      reason: (v) => (action === "reject" && !v.trim() ? "Say why it's rejected" : null),
    },
  });

  // each time it opens: what's still owed (to record) or what came in (to refund), and now
  useEffect(() => {
    if (!action) return;
    const amount =
      action === "markReceived"
        ? !Number.isNaN(owed) ? Math.max(owed - (Number.isNaN(received) ? 0 : received), 0) || owed : ""
        : action === "refund"
          ? Number.isNaN(received) ? "" : received
          : "";
    form.setValues({ amount, at: new Date(), senderName: "", senderBank: "", reference: "", note: "", reason: "" });
    form.resetDirty();
    form.clearErrors();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset per opening
  }, [action, transfer?.id]);

  if (!action || !transfer) return null;

  const failed = action === "retry" ? lastPayout(transfer) : null;
  const text = (v: string) => v.trim() || undefined;

  const submit = form.onSubmit(async (v) => {
    setSending(true);
    try {
      const amount = Number(v.amount).toFixed(2);
      const at = v.at ? v.at.toISOString() : new Date().toISOString();
      const id = transfer.id;
      const result =
        action === "markReceived"
          ? await markTransferReceived(id, { amount, receivedAt: at, senderName: text(v.senderName), senderBank: text(v.senderBank), note: text(v.note) })
          : action === "recheck"
            ? await recheckTransferPayment(id)
            : action === "approve"
              ? await approveTransferPayout(id, text(v.note))
              : action === "retry"
                ? await retryTransferPayout(id, text(v.note))
                : action === "reject"
                  ? await rejectTransfer(id, v.reason.trim())
                  : await markTransferRefunded(id, { amount, reference: text(v.reference), refundedAt: at, note: text(v.note) });

      const message = result.message || `${ACTION_LABEL[action]}: done`;
      // nothing new found, or the payment is short: worth reading, not a success
      const notice = /no new|short|not enough|less than/i.test(message) || result.transfer?.status?.toUpperCase() === "ACTION_REQUIRED";
      (notice ? handleInfo : handleSuccess)(ACTION_LABEL[action], message);
      onDone(result.transfer);
      onClose();
    } catch (err) {
      handleError(`Couldn't ${ACTION_LABEL[action].toLowerCase()}`, apiErrorMessage(err));
    } finally {
      setSending(false);
    }
  });

  const dateField = (label: string) => (
    <DateTimePicker
      label={label}
      withAsterisk
      valueFormat="DD MMM YYYY, hh:mm A"
      maxDate={new Date()}
      leftSection={<IconCalendarMonth size={16} />}
      popoverProps={{ withinPortal: true }}
      classNames={{ input: styles.dateInput, label: styles.dateLabel }}
      {...form.getInputProps("at")}
    />
  );

  const amountField = (label: string) => (
    <NumberInputWithInsideLabel
      label={label}
      withAsterisk
      decimalScale={2}
      fixedDecimalScale
      rightSection={<span className={styles.currencyTag}>{currency}</span>}
      rightSectionWidth={56}
      {...form.getInputProps("amount")}
    />
  );

  return (
    <Modal opened onClose={sending ? () => undefined : onClose} centered radius={16} size={480} closeButtonProps={closeButtonProps}
      title={<span className={styles.modalTitle}>{ACTION_LABEL[action]}</span>}>
      <form onSubmit={submit} noValidate>
        <Stack gap={16}>
          <Text fz={14} c="var(--prune-text-gray-500)">
            {INTRO[action]} <strong className={styles.modalRef}>{transfer.reference}</strong>
          </Text>

          {action === "markReceived" && (
            <>
              {!Number.isNaN(owed) && (
                <Text fz={12} c="var(--prune-text-gray-500)">
                  Owed {money2(owed, currency)}
                  {!Number.isNaN(received) && received > 0 ? ` · received so far ${money2(received, currency)}` : ""}
                </Text>
              )}
              {amountField("Amount received")}
              {dateField("Received at")}
              <TextInputWithInsideLabel label="Sender name" withAsterisk={false} {...form.getInputProps("senderName")} />
              <TextInputWithInsideLabel label="Sender bank" withAsterisk={false} {...form.getInputProps("senderBank")} />
              <TextareaWithInsideLabel label="Note" withAsterisk={false} autosize minRows={2} {...form.getInputProps("note")} />
            </>
          )}

          {action === "refund" && (
            <>
              {amountField("Amount refunded")}
              <TextInputWithInsideLabel label="Bank reference" withAsterisk={false} {...form.getInputProps("reference")} />
              {dateField("Refunded at")}
              <TextareaWithInsideLabel label="Note" withAsterisk={false} autosize minRows={2} {...form.getInputProps("note")} />
            </>
          )}

          {(action === "approve" || action === "retry") && (
            <>
              {failed?.failureReason && (
                <Text fz={12} className={styles.failNote}>
                  Attempt {failed.attempt} failed: {failed.failureReason}
                </Text>
              )}
              <TextareaWithInsideLabel label="Note" withAsterisk={false} autosize minRows={3} {...form.getInputProps("note")} />
            </>
          )}

          {action === "reject" && (
            <TextareaWithInsideLabel label="Reason" withAsterisk autosize minRows={3} {...form.getInputProps("reason")} />
          )}

          <div className={styles.modalActions}>
            <SecondaryBtn text="Cancel" action={onClose} disabled={sending} fw={600} />
            <PrimaryBtn
              text={CONFIRM[action]}
              type="submit"
              loading={sending}
              fw={600}
              {...(action === "reject" ? { color: "#d92d20", c: "#fff" } : {})}
            />
          </div>
        </Stack>
      </form>
    </Modal>
  );
}
