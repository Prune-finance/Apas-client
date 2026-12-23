"use client";

import { Flex, Modal, PasswordInput, Stack, Text } from "@mantine/core";
import { useState } from "react";

import {
  BackupCodesModal,
  ConfirmSetupModal,
  ConnectAppModal,
  modalStyles,
  SecuredModal,
} from "@/app/auth/login/TwoFactorModals";
import { OtpInput } from "@/ui/components/OtpInput";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import {
  confirmAuthenticatorChange,
  startAuthenticatorChange,
  TwoFactorStatus,
} from "@/lib/api/settings";

type Step = "verify" | "qr" | "confirm" | "backup" | "secured";

/**
 * Settings → Security → Authenticator → Change. Uses the sign-in 2FA screens
 * (app/auth/login/TwoFactorModals):
 *   verify  – password + a code from the current app   POST /v1/auth/2fa/change
 *   qr      – scan the new app's QR code
 *   confirm – a code from the new app                  POST /v1/auth/2fa/change/confirm
 *   backup  – the new backup codes (shown once)
 *   secured – done
 */
export default function ChangeAuthenticator({
  opened,
  onClose,
  onChanged,
}: {
  opened: boolean;
  onClose: () => void;
  /** the new 2FA status, once the new app is confirmed */
  onChanged: (status: TwoFactorStatus) => void;
}) {
  const { handleError } = useNotification();
  const [step, setStep] = useState<Step>("verify");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [qr, setQr] = useState({ qrCode: "", manualKey: "" });
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  const reset = () => {
    setStep("verify");
    setPassword("");
    setCode("");
    setQr({ qrCode: "", manualKey: "" });
    setBackupCodes([]);
  };

  const close = () => {
    reset();
    onClose();
  };

  const verify = async () => {
    if (!password || code.length < 6 || verifying) return;
    setVerifying(true);
    try {
      const data = await startAuthenticatorChange({ password, code });
      setQr({ qrCode: data.qrCode ?? "", manualKey: data.manualKey ?? "" });
      // the password isn't needed past this step
      setPassword("");
      setCode("");
      setStep("qr");
    } catch (err) {
      handleError("Couldn't verify you", apiErrorMessage(err, "Check your password and code, then try again."));
    } finally {
      setVerifying(false);
    }
  };

  const confirm = async (newCode: string) => {
    setConfirming(true);
    try {
      const data = await confirmAuthenticatorChange(newCode);
      const { backupCodes: codes, ...status } = data;
      onChanged(status);
      setBackupCodes(codes ?? []);
      setStep(codes?.length ? "backup" : "secured");
    } catch (err) {
      handleError("Incorrect code", apiErrorMessage(err, "The code you entered is incorrect. Please try again."));
    } finally {
      setConfirming(false);
    }
  };

  // once the new app is confirmed the change is done: only the last two steps are left
  const done = step === "backup" || step === "secured";

  return (
    <>
      <Modal
        opened={opened && step === "verify"}
        onClose={close}
        title="Change authenticator app"
        styles={modalStyles}
        size={520}
        centered
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          <Stack gap={20}>
            <Text fz={14} c="var(--prune-text-gray-500)">
              To switch to a new app, confirm it&apos;s you with your password and a code from your current
              authenticator app.
            </Text>
            <PasswordInput
              label="Password"
              placeholder="Your sign-in password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              styles={{ input: { height: 48, borderRadius: 8 }, label: { marginBottom: 6, fontSize: 14 } }}
            />
            <Stack gap={8}>
              <Text fz={14} fw={500} c="var(--prune-text-gray-700)">
                Code from your current app
              </Text>
              <Flex justify="center">
                <OtpInput value={code} onChange={setCode} boxSize={48} aria-label="Code from your current app" />
              </Flex>
            </Stack>
            <Flex justify="flex-end" gap={12} mt={8}>
              <SecondaryBtn
                text="Cancel"
                fw={600}
                fz={12}
                action={close}
                radius={4}
                h={40}
                w={106}
                c="#344054"
                styles={{ root: { border: "1px solid #d0d5dd" } }}
              />
              <PrimaryBtn
                text="Continue"
                type="submit"
                fw={600}
                fz={12}
                radius={4}
                h={40}
                px={18}
                loading={verifying}
                disabled={!password || code.length < 6}
              />
            </Flex>
          </Stack>
        </form>
      </Modal>

      <ConnectAppModal
        opened={opened && step === "qr"}
        onCancel={close}
        onContinue={() => setStep("confirm")}
        qrCode={qr.qrCode}
        manualKey={qr.manualKey}
      />

      <ConfirmSetupModal
        opened={opened && step === "confirm"}
        onClose={close}
        onConfirm={confirm}
        loading={confirming}
        title="Confirm your new app"
        description="Enter the 6-digit code from your new authenticator app."
      />

      <BackupCodesModal
        opened={opened && step === "backup"}
        onContinue={() => setStep("secured")}
        codes={backupCodes}
      />

      <SecuredModal
        opened={opened && done && step === "secured"}
        onOkay={close}
        loading={false}
        message="Your new authenticator app is on. Next time you sign in, use the code from it."
      />
    </>
  );
}
