import { useEffect } from "react";
import { BankCheckState } from "@/lib/data/beneficiaries/types";

/** A bank found from the details fills in the bank name (then locked: see bankFieldExtras). */
export function useFillBankName(
  check: BankCheckState,
  current: string,
  set: (name: string) => void,
) {
  const name = check.bank?.name?.trim();
  useEffect(() => {
    if (name && name !== current) set(name);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a bank is found
  }, [name]);
}
