import { ReactNode, useEffect } from "react";
import { Loader } from "@mantine/core";
import { IconCircleCheckFilled } from "@tabler/icons-react";
import type { AccountKey } from "./beneficiaryForm";
import { BANK_TRIGGER, BankCheck, BankScheme } from "./beneficiaryBank";
import styles from "./styles.module.scss";

type Check = BankCheck & { scheme: BankScheme | null };

/**
 * Extra props for a beneficiary account input: the API's error for that field
 * (after the form's own), and a loader / tick on the field that starts the check.
 */
export function bankFieldExtras(
  check: Check,
  key: AccountKey,
  formError: ReactNode
): { error?: ReactNode; rightSection?: ReactNode } {
  const extras: { error?: ReactNode; rightSection?: ReactNode } = {};
  const apiError = check.fieldErrors[key];
  if (!formError && apiError) extras.error = apiError;
  if (check.scheme && BANK_TRIGGER[check.scheme] === key) {
    if (check.status === "validating") extras.rightSection = <Loader size={14} color="#97ad05" />;
    else if (check.status === "valid")
      extras.rightSection = <IconCircleCheckFilled size={18} color="#12b76a" aria-label="Bank details verified" />;
  }
  return extras;
}

/** A bank found from the details fills in the bank name (still editable). */
export function useFillBankName(check: Check, current: string, set: (name: string) => void) {
  const name = check.bank?.name?.trim();
  useEffect(() => {
    if (name && name !== current) set(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a bank is found
  }, [name]);
}

/** The check isn't done, or it failed: the beneficiary can't be saved yet. */
export const bankCheckBlocks = (check: Check) =>
  check.status === "validating" || check.status === "invalid";

/** An error from the check that isn't tied to one field. */
export function BankCheckMessage({ check }: { check: Check }) {
  if (check.status !== "invalid" || !check.message) return null;
  return (
    <p className={styles.bankCheckError} role="alert">
      {check.message}
    </p>
  );
}
