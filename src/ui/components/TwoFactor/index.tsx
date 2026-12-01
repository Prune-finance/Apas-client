"use client";

import { Box, Checkbox, PinInput, Stack, Text, TextInput } from "@mantine/core";
import axios from "axios";
import Cookies from "js-cookie";
import { useState } from "react";
import { z } from "zod";
import { parseError } from "@/lib/actions/auth";
import { UserData } from "@/lib/hooks/admins";
import useNotification from "@/lib/hooks/notification";
import User from "@/lib/store/user";
import { PrimaryBtn } from "@/ui/components/Buttons";

const challengeSchema = z.object({
  challengeToken: z.string().min(1),
  expiresIn: z.number().positive(),
  twoFactorRequired: z.boolean(),
  twoFactorSetupRequired: z.boolean(),
}).refine((value) => value.twoFactorRequired !== value.twoFactorSetupRequired);

export type TwoFactorChallenge = z.infer<typeof challengeSchema>;

export function readTwoFactorChallenge(response: unknown): TwoFactorChallenge {
  console.log(response);
  return response as TwoFactorChallenge;
}

const setupSchema = z.object({
  data: z.object({ qrCode: z.string().startsWith("data:image/"), manualKey: z.string().min(1) }),
});

const signInSchema = z.object({
  data: z.object({
    id: z.string().min(1),
    email: z.string().email(),
    backupCodes: z.array(z.string().min(1)).optional(),
    usedBackupCode: z.boolean().optional(),
  }).passthrough(),
  meta: z.object({ token: z.string().min(1) }),
});

type Props = {
  challenge: TwoFactorChallenge;
  destination: string;
  loginPath: string;
};

export default function TwoFactor({ challenge, destination, loginPath }: Props) {
  const { handleError, handleSuccess } = useNotification();
  const { setUser } = User();
  const [setup, setSetup] = useState<z.infer<typeof setupSchema>["data"] | null>(null);
  const [code, setCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState<z.infer<typeof signInSchema> | null>(null);
  const [saved, setSaved] = useState(false);
  const [codeError, setCodeError] = useState("");

  const completeSignIn = (response: z.infer<typeof signInSchema>) => {
    const { backupCodes, usedBackupCode, ...user } = response.data as typeof response.data & UserData;
    setUser(user);
    Cookies.set("auth", response.meta.token, { expires: 0.25 });
    handleSuccess("Authentication Successful", usedBackupCode
      ? "Welcome back. Your backup code has been used."
      : "Welcome back");
    window.location.replace(destination);
  };

  const startSetup = async () => {
    setProcessing(true);
    try {
      const { data } = await axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}/auth/login/2fa/setup`, {
        challengeToken: challenge.challengeToken,
      });
      setSetup(setupSchema.parse(data).data);
    } catch (error) {
      handleError("Unable to start setup", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = code.trim();
    if ((!useBackup && !/^\d{6}$/.test(value)) || (useBackup && !value)) {
      setCodeError(useBackup ? "Enter a backup code" : "Enter the 6-digit authentication code");
      return;
    }
    setCodeError("");
    setProcessing(true);
    try {
      const endpoint = challenge.twoFactorSetupRequired ? "/auth/login/2fa/setup/confirm" : "/auth/login/2fa";
      const { data } = await axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}${endpoint}`, {
        challengeToken: challenge.challengeToken,
        code: value,
      });
      const response = signInSchema.parse(data);
      if (challenge.twoFactorSetupRequired) {
        if (!response.data.backupCodes?.length) throw new Error("Backup codes were not returned. Sign in again.");
        setCompleted(response);
      } else {
        completeSignIn(response);
      }
    } catch (error) {
      handleError("Two-factor authentication failed", parseError(error));
    } finally {
      setProcessing(false);
    }
  };

  if (completed) {
    return (
      <Stack mt="md">
        <Text fw={600}>Save your backup codes</Text>
        <Text size="sm">Store these codes somewhere safe. Each can be used once, and they will not be shown again.</Text>
        <Box component="pre" style={{ whiteSpace: "pre-wrap", userSelect: "text" }}>
          {completed.data.backupCodes?.join("\n")}
        </Box>
        <Checkbox label="I have saved my backup codes" checked={saved} onChange={(event) => setSaved(event.currentTarget.checked)} />
        <PrimaryBtn text="Continue" disabled={!saved} action={() => completeSignIn(completed)} />
      </Stack>
    );
  }

  return (
    <Stack mt="md">
      {challenge.twoFactorSetupRequired ? (
        <>
          <Text fw={600}>Set up two-factor authentication</Text>
          <Text size="sm">Add this account to your authenticator app, then enter its six-digit code.</Text>
          {!setup ? (
            <PrimaryBtn text="Set up authenticator" loading={processing} action={startSetup} />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={setup.qrCode} alt="Authenticator setup QR code" width={200} height={200} />
              <Text size="sm">Manual setup key: <Text span fw={600} style={{ overflowWrap: "anywhere" }}>{setup.manualKey}</Text></Text>
            </>
          )}
        </>
      ) : (
        <>
          <Text fw={600}>Two-factor authentication</Text>
          <Text size="sm">Enter the code from your authenticator app or use a backup code.</Text>
        </>
      )}
      {(!challenge.twoFactorSetupRequired || setup) && (
        <Box component="form" onSubmit={verify}>
          {useBackup ? (
            <TextInput label="Backup code" value={code} onChange={(event) => setCode(event.currentTarget.value)} error={codeError} autoComplete="one-time-code" />
          ) : (
            <Stack gap={3}>
              <Text size="sm" component="label">Authentication code</Text>
              <PinInput aria-label="Authentication code" oneTimeCode type="number" length={6} value={code} onChange={setCode} error={!!codeError} />
              {codeError && <Text size="xs" c="red">{codeError}</Text>}
            </Stack>
          )}
          {!challenge.twoFactorSetupRequired && (
            <PrimaryBtn type="button" variant="transparent" px={0} text={useBackup ? "Use authenticator code" : "Use a backup code"} action={() => { setUseBackup(!useBackup); setCode(""); setCodeError(""); }} />
          )}
          <PrimaryBtn type="submit" fullWidth mt="md" text="Verify" loading={processing} />
        </Box>
      )}
      <Text size="sm">If the request has expired, sign in again.</Text>
      <PrimaryBtn type="button" action={() => window.location.assign(loginPath)} variant="transparent" text="Back to login" />
    </Stack>
  );
}
