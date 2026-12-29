"use client";

import { Checkbox, Stack } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { useState } from "react";

import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { PasswordInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { changePassword } from "@/lib/api/settings";
import { passwordChange, PasswordChangeType, validatePasswordChange } from "@/lib/schema";

const RULES: [string, (p: string) => boolean][] = [
  ["8 characters", (p) => p.length >= 8],
  ["1 uppercase letter", (p) => /[A-Z]/.test(p)],
  ["1 lowercase letter", (p) => /[a-z]/.test(p)],
  ["1 digit", (p) => /\d/.test(p)],
  ["1 special character", (p) => /[^A-Za-z0-9]/.test(p)],
];

/**
 * Settings → Security → Password: POST /v1/auth/change-password
 * { oldPassword, newPassword }. The API signs the other devices out.
 * (Forgot password on the sign-in page keeps its own email-code flow.)
 */
export default function ChangePasswordForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { handleError, handleSuccess } = useNotification();
  const [saving, setSaving] = useState(false);

  const form = useForm<PasswordChangeType>({
    initialValues: passwordChange,
    validate: zodResolver(validatePasswordChange),
  });

  const submit = async ({ oldPassword, newPassword }: PasswordChangeType) => {
    setSaving(true);
    try {
      const res = await changePassword({ oldPassword, newPassword });
      handleSuccess("Password changed", res?.message || "Password changed. Your other devices have been signed out");
      onDone();
    } catch (err) {
      const msg = apiErrorMessage(err, "We couldn't change your password");
      // "Incorrect password" belongs to the current password field
      if (/incorrect|wrong|invalid/i.test(msg) && /password/i.test(msg)) form.setFieldError("oldPassword", msg);
      else handleError("Password not changed", msg);
    } finally {
      setSaving(false);
    }
  };

  const newPassword = form.values.newPassword;

  return (
    <form onSubmit={form.onSubmit(submit)} noValidate>
      <Stack gap={24}>
        <Stack gap={16}>
          <PasswordInputWithInsideLabel
            label="Current password"
            autoComplete="current-password"
            {...form.getInputProps("oldPassword")}
          />
          <PasswordInputWithInsideLabel
            label="New password"
            autoComplete="new-password"
            {...form.getInputProps("newPassword")}
          />
          <PasswordInputWithInsideLabel
            label="Confirm new password"
            autoComplete="new-password"
            {...form.getInputProps("confirmPassword")}
          />
          <Stack gap={8} aria-live="polite">
            {RULES.map(([label, test]) => (
              <Checkbox
                key={label}
                checked={test(newPassword)}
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
