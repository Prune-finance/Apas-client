"use client";

import { parseError } from "@/lib/actions/auth";
import useNotification from "@/lib/hooks/notification";
import { LoginType, loginValues, validateLogin } from "@/lib/schema/auth";
import { PrimaryBtn } from "@/ui/components/Buttons";
import LoginHeader from "@/ui/components/LoginHeader";
import TwoFactor, { readTwoFactorChallenge, TwoFactorChallenge } from "@/ui/components/TwoFactor";
import {
  Box,
  Checkbox,
  PasswordInput,
  TextInput,
} from "@mantine/core";
import { useForm, zodResolver } from "@mantine/form";
import axios from "axios";
import { Suspense, useState } from "react";

import styles from "@/ui/styles/auth.module.scss";
import classes from "@/ui/styles/containedInput.module.scss";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect");
  const [processing, setProcessing] = useState(false);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);

  const { handleError } = useNotification();

  const form = useForm<LoginType>({
    initialValues: loginValues,
    validate: zodResolver(validateLogin),
  });

  const handleLogin = async () => {
    setProcessing(true);
    try {
      const { hasErrors } = form.validate();
      console.log(hasErrors);
      if (hasErrors) {
        return;
      }

      const authUrl = "/api/auth/login";
      const { data } = await axios.post(authUrl, form.values);
      console.log(data);
      setChallenge(readTwoFactorChallenge(data?.meta));
      form.setFieldValue("password", "");
    } catch (error) {
      handleError("An error occurred", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  if (challenge) {
    return (
      <>
        <LoginHeader isTwoFactor />
        <TwoFactor challenge={challenge} destination={redirect || "/"} loginPath="/auth/login" />
      </>
    );
  }

  return (
    <>
      <LoginHeader isTwoFactor={false} />
      <Box component="form" onSubmit={form.onSubmit(() => handleLogin())}>
        <TextInput
          mt="md"
          classNames={classes}
          label="Email"
          size="xs"
          flex={1}
          placeholder="Enter Email"
          {...form.getInputProps("email")}
        />

        <PasswordInput
          mt="md"
          classNames={classes}
          styles={{
            input: {
              border: "1px solid var(--prune-text-gray-300)",
              "&:focus": { border: "none", outline: "none" },
              "&:active": { border: "none", outline: "none" },
            },

            innerInput: {
              border: "none",
              outline: "none",
              paddingTop: "18px",
              height: "100%",
            },
          }}
          label="Password"
          flex={1}
          placeholder="Enter Password"
          size="xs"
          {...form.getInputProps("password")}
          color="#C1DD06"
        />

        {/* <LoginInput form={form} label="email" />
        <LoginInput form={form} label="password" /> */}

        <div className={styles.login__actions}>
          <Checkbox label="Remember me" size="xs" color="#C1DD06" />
        </div>

        <PrimaryBtn
          // action={handleLogin}
          loading={processing}
          fullWidth
          text="Log In"
          type="submit"
          fz={14}
          fw={600}
          mt={32}
        />

        <PrimaryBtn
          text="Forgot Password?"
          variant="transparent"
          fz={14}
          fw={600}
          mt={32}
          w="15ch"
          p={0}
          c="var(--prune-primary-800)"
          link="/auth/forgot-password"
        />

        {/* <Group gap={2}>
          <Text fz={14} className={styles.rdr__text}>
            New user?{" "}
          </Text>
          <PrimaryBtn
            text="Learn how to sign up"
            variant="transparent"
            fz={14}
            fw={600}
            p={0}
            c="var(--prune-primary-800)"
            link="https://prune-payments.gitbook.io/prune-api-services/"
          />
        </Group> */}
      </Box>
    </>
  );
}

export default function LoginFormSuspense() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
