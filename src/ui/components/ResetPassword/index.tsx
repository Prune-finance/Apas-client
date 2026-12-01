"use client";

import { Box, Paper, PasswordInput, Text, TextInput } from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import axios from "axios";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PruneIcon from "@/assets/icon.png";
import { parseError } from "@/lib/actions/auth";
import useNotification from "@/lib/hooks/notification";
import { resetPasswordSchema, ResetPasswordType, resetPasswordValues } from "@/lib/schema";
import { PrimaryBtn } from "@/ui/components/Buttons";
import { inter } from "@/ui/fonts";
import styles from "@/app/auth/reset-password/style.module.scss";

export default function ResetPassword({ admin = false }: { admin?: boolean }) {
  const [processing, setProcessing] = useState(false);
  const { handleError, handleSuccess } = useNotification();
  const { push } = useRouter();
  const loginPath = admin ? "/auth/admin/login" : "/auth/login";
  const form = useForm<ResetPasswordType>({
    initialValues: resetPasswordValues,
    validate: zodResolver(resetPasswordSchema),
  });

  const handleReset = async (values: ResetPasswordType) => {
    setProcessing(true);
    try {
      await axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}/${admin ? "admin" : "auth"}/reset-password`, {
        token: values.token.trim(),
        code: values.code.trim(),
        password: values.password,
      });
      handleSuccess("Successful! Password Reset", "Your password has been changed successfully");
      push(loginPath);
    } catch (error) {
      handleError("Password Reset Failed", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className={styles.container}>
      <Paper w={476} className={styles.paper}>
        <Image width={29} height={29} src={PruneIcon} alt="prune icon" />
        <Text c="var(--prune-text-gray-900)" fz={24} fw={600} mt={27} mb={0}>Reset Password</Text>
        <Text fz={14} fw={400} m={0} p={0} c="var(--prune-text-gray-600)" style={{ fontFamily: inter.style.fontFamily }}>
          Enter the reset token from your email and an authenticator or backup code. If you have not enrolled, contact support.
        </Text>
        <Box component="form" onSubmit={form.onSubmit(handleReset)} w="100%">
          <TextInput mt={30} label="Reset token" placeholder="Paste the token from your email" {...form.getInputProps("token")} classNames={{ input: styles.input }} />
          <TextInput mt="md" label="Authenticator or backup code" placeholder="Enter your code" autoComplete="one-time-code" {...form.getInputProps("code")} classNames={{ input: styles.input }} />
          <PasswordInput mt="md" label="New password" placeholder="Enter New Password" {...form.getInputProps("password")} classNames={{ input: styles.input }} />
          <PasswordInput mt="md" label="Confirm password" placeholder="Confirm New Password" {...form.getInputProps("confirmPassword")} classNames={{ input: styles.input }} />
          <PrimaryBtn text="Reset Password" fullWidth mt={39} fw={600} type="submit" loading={processing} />
        </Box>
        <PrimaryBtn text="Go back to Login" link={loginPath} mt={10} td="underline" variant="transparent" c="var(--prune-primary-700)" fz={14} fw={600} />
        <PrimaryBtn
          text={admin ? "Reset a business user password" : "Reset an admin password"}
          link={admin ? "/auth/reset-password" : "/auth/admin/reset-password"}
          variant="transparent"
          c="var(--prune-primary-700)"
          fz={14}
          fw={600}
        />
      </Paper>
    </div>
  );
}
