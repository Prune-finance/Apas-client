"use client";

import { Checkbox, PasswordInput, Stack, Text, UnstyledButton } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { useState } from "react";

import { OtpInput } from "@/ui/components/OtpInput";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import useNotification from "@/lib/hooks/notification";
import useCountdown from "@/lib/hooks/countdown";
import { apiErrorMessage } from "@/lib/api/errors";
import { requestPasswordCode, resetPassword } from "@/lib/api/settings";
import { resetPasswordSchema, ResetPasswordType, resetPasswordValues } from "@/lib/schema";

const RESEND_COOLDOWN = 90;

const passwordStyles = {
  input: { height: 48, border: "1px solid var(--prune-text-gray-100)", borderRadius: 8 },
  innerInput: { paddingLeft: 15, paddingRight: 15, fontSize: 14, color: "var(--prune-text-gray-700)", height: "100%" },
};

const RULES: [string, (p: string) => boolean][] = [
  ["8 characters", (p) => p.length >= 8],
  ["1 uppercase letter", (p) => /[A-Z]/.test(p)],
  ["1 lowercase letter", (p) => /[a-z]/.test(p)],
  ["1 digit", (p) => /\d/.test(p)],
  ["1 special character", (p) => /[^A-Za-z0-9]/.test(p)],
];

/**
 * Settings → Security → Password. Emails a code to the signed-in user
 * (POST /v1/auth/forgot-password), then sets the new password with it
 * (POST /v1/auth/reset-password { email, token, password }).
 */
export default function PasswordResetForm({ email, onDone, onCancel }: {
  email: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { handleError, handleSuccess } = useNotification();
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const resendTimer = useCountdown(RESEND_COOLDOWN);

  const form = useForm<ResetPasswordType>({
    initialValues: resetPasswordValues,
    validate: zodResolver(resetPasswordSchema),
  });

  const sendCode = async () => {
    if (!email) return handleError("Can't send a code", "We couldn't find the email on your account. Sign in again.");
    if (resendTimer.running) return;
    setSending(true);
    try {
      await requestPasswordCode(email);
      form.setFieldValue("otp", "");
      setSent(true);
      resendTimer.start();
      handleSuccess("Code sent", `We've emailed a 6-digit code to ${email}.`);
    } catch (err) {
      handleError("Code not sent", apiErrorMessage(err, "We couldn't send the code"));
    } finally {
      setSending(false);
    }
  };

  const submit = async ({ otp, password }: ResetPasswordType) => {
    setSaving(true);
    try {
      await resetPassword({ email, code: String(otp), password });
      handleSuccess("Password changed", "Use your new password next time you sign in.");
      onDone();
    } catch (err) {
      handleError("Password not changed", apiErrorMessage(err, "We couldn't change your password"));
    } finally {
      setSaving(false);
    }
  };

  if (!sent) {
    return (
      <Stack gap={24}>
        <Text fz={14} c="var(--prune-text-gray-500)" lh={1.5}>
          To keep your account safe, we&apos;ll email a 6-digit code to{" "}
          <Text span fw={600} c="var(--prune-text-gray-700)">
            {email || "your email"}
          </Text>
          . You&apos;ll use it to set your new password.
        </Text>
        <Stack gap={12} style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <SecondaryBtn text="Cancel" action={onCancel} size="sm" />
          <PrimaryBtn text="Send code" action={sendCode} loading={sending} size="sm" />
        </Stack>
      </Stack>
    );
  }

  const password = form.values.password;

  return (
    <form onSubmit={form.onSubmit(submit)} noValidate>
      <Stack gap={24}>
        <Stack gap={6}>
          <Text fz={14} c="var(--prune-text-gray-500)" lh={1.5}>
            Enter the 6-digit code sent to {email}. It expires in 10 minutes.
          </Text>
          <OtpInput boxSize={48} {...form.getInputProps("otp")} error={!!form.errors.otp} aria-label="Code from your email" />
          {!!form.errors.otp && (
            <Text fz={12} c="var(--prune-warning)">
              {form.errors.otp}
            </Text>
          )}
          <Text fz={12} c="var(--prune-text-gray-500)">
            Didn&apos;t get a code?{" "}
            <UnstyledButton
              type="button"
              onClick={sendCode}
              disabled={sending || resendTimer.running}
              fz={12}
              fw={600}
              c={resendTimer.running ? "var(--prune-text-gray-400)" : "var(--prune-primary-800)"}
              td={resendTimer.running ? "none" : "underline"}
            >
              {sending ? "Sending..." : resendTimer.running ? `Resend in ${resendTimer.label}` : "Resend code"}
            </UnstyledButton>
          </Text>
        </Stack>

        <Stack gap={16}>
          <PasswordInput
            styles={passwordStyles}
            placeholder="New password"
            autoComplete="new-password"
            {...form.getInputProps("password")}
          />
          <PasswordInput
            styles={passwordStyles}
            placeholder="Confirm new password"
            autoComplete="new-password"
            {...form.getInputProps("confirmPassword")}
          />
          <Stack gap={8} aria-live="polite">
            {RULES.map(([label, test]) => (
              <Checkbox
                key={label}
                checked={test(password)}
                readOnly
                tabIndex={-1}
                label={label}
                size="xs"
                color="var(--prune-primary-700)"
              />
            ))}
          </Stack>
        </Stack>

        <Stack gap={12} style={{ flexDirection: "row", justifyContent: "flex-end" }}>
          <SecondaryBtn text="Cancel" action={onCancel} size="sm" disabled={saving} />
          <PrimaryBtn text="Change password" type="submit" loading={saving} size="sm" />
        </Stack>
      </Stack>
    </form>
  );
}
