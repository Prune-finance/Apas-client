"use client";

import { Box, Checkbox, Flex, PasswordInput, Stack, Text } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import { useMemo, useState } from "react";

import styles from "@/components/settings/styles/styles.module.scss";
import { changePassword } from "@/lib/api/settings";
import useNotification from "@/lib/hooks/notification";
import {
  passwordChange,
  PasswordChangeType,
  validatePasswordChange,
} from "@/lib/schema";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { apiErrorMessage } from "@/lib/api/errors";

/** Settings → Security → Password: the form and its password rules checklist. */
export default function ChangePasswordForm({ onDone }: { onDone?: () => void } = {}) {
  const { handleSuccess, handleError } = useNotification();
  const [processing, setProcessing] = useState(false);

  const passwordForm = useForm<PasswordChangeType>({
    initialValues: passwordChange,
    validate: zodResolver(validatePasswordChange),
  });

  const checks = useMemo(() => {
    const { newPassword } = passwordForm.values;

    const is8Char = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumber = /\d/.test(newPassword);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);

    return { is8Char, hasUpperCase, hasNumber, hasSpecialChar, hasLowerCase };
  }, [passwordForm]);

  const handlePasswordChange = async () => {
    setProcessing(true);
    try {
      const { errors, hasErrors } = passwordForm.validate();
      if (hasErrors) {
        return console.log(errors);
      }

      const { newPassword, confirmPassword } = passwordForm.values;
      if (newPassword !== confirmPassword) {
        return handleError(
          "Action Failed",
          "New password must match confirm password"
        );
      }

      await changePassword(passwordForm.values);

      handleSuccess("Action Successful", "Your password has been updated");
      passwordForm.reset();
      onDone?.();
    } catch (error) {
      handleError("Action Failed", apiErrorMessage(error, "We couldn't change your password"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Flex mt={onDone ? 8 : 30} gap={{ base: 32, sm: 100 }} direction={{ base: "column", sm: "row" }}>
      <Box
        style={{ display: "flex", flexDirection: "column", gap: 20 }}
        flex={1}
        component="form"
        onSubmit={passwordForm.onSubmit(() => handlePasswordChange())}
      >
        <PasswordInput
          classNames={{ input: styles.input, label: styles.label }}
          placeholder="Current Password"
          {...passwordForm.getInputProps("oldPassword")}
        />
        <PasswordInput
          classNames={{ input: styles.input, label: styles.label }}
          placeholder="New Password"
          {...passwordForm.getInputProps("newPassword")}
        />
        <PasswordInput
          classNames={{ input: styles.input, label: styles.label }}
          placeholder="Confirm new Password"
          {...passwordForm.getInputProps("confirmPassword")}
        />

        <Flex mb={20} mt={40} justify="flex-end" gap={15}>
          <SecondaryBtn
            text="Cancel"
            action={passwordForm.reset}
            size="sm"
          />

          <PrimaryBtn
            text="Save Changes"
            type="submit"
            size="sm"
            loading={processing}
          />
        </Flex>
      </Box>

      <Stack flex={1}>
        <Box>
          <Text fz={18} fw={600} c="var(--prune-text-gray-800)" mb={0}>
            Please Note
          </Text>
          <Text fz={12} className="grey-400">
            Your new password must contain the following below.
          </Text>
        </Box>

        <Checkbox
          checked={checks.is8Char}
          label="8 characters"
          color="var(--prune-primary-700)"
        />
        <Checkbox
          checked={checks.hasSpecialChar}
          label="1 special character"
          color="var(--prune-primary-700)"
        />
        <Checkbox
          checked={checks.hasNumber}
          label="1 digit"
          color="var(--prune-primary-700)"
        />
        <Checkbox
          checked={checks.hasUpperCase}
          label="1 uppercase letter"
          color="var(--prune-primary-700)"
        />
        <Checkbox
          checked={checks.hasLowerCase}
          label="1 lowercase letter"
          color="var(--prune-primary-700)"
        />
      </Stack>
    </Flex>
  );
}
