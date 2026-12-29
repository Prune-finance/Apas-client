import styles from "@/components/send-money/styles/styles.module.scss";
import { Loader } from "@mantine/core";
import { IconCircleCheckFilled } from "@tabler/icons-react";
import { ReactNode } from "react";
import { BANK_TRIGGER } from "@/lib/data/beneficiaries/accountFields";
import { AccountKey, BankCheckState } from "@/lib/data/beneficiaries/types";

/**
 * Extra props for a beneficiary account input: the API's error for that field
 * (after the form's own), and a loader / tick on the field that starts the check.
 */
export function bankFieldExtras(
  check: BankCheckState,
  key: AccountKey,
  formError: ReactNode,
): { error?: ReactNode; rightSection?: ReactNode; disabled?: boolean } {
  const extras: { error?: ReactNode; rightSection?: ReactNode; disabled?: boolean } = {};
  const apiError = check.fieldErrors[key];
  if (!formError && apiError) extras.error = apiError;
  // the check found the bank: its name is filled in and can't be changed
  // (editing the details that found it runs the check again and frees it)
  if (key === "bankName" && check.status === "valid" && check.bank?.name?.trim()) extras.disabled = true;
  if (check.scheme && BANK_TRIGGER[check.scheme] === key) {
    if (check.status === "validating")
      extras.rightSection = <Loader size={14} color="#97ad05" />;
    else if (check.status === "valid")
      extras.rightSection = (
        <IconCircleCheckFilled
          size={18}
          color="#12b76a"
          aria-label="Bank details verified"
        />
      );
  }
  return extras;
}

/** An error from the check that isn't tied to one field. */
export function BankCheckMessage({ check }: { check: BankCheckState }) {
  if (check.status !== "invalid" || !check.message) return null;
  return (
    <p className={styles.bankCheckError} role="alert">
      {check.message}
    </p>
  );
}
