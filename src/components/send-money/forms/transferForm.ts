import type { UseFormReturnType } from "@mantine/form";

import countries from "@/assets/countries.json";
import { BeneficiaryFormValues } from "@/lib/data/beneficiaries/types";
import { specFor } from "@/lib/data/beneficiaries/accountFields";
import {
  NARRATION_MAX,
  PartyValues,
  emptyAccount,
  emptyParty,
  validateBeneficiary,
  validateExtras,
} from "@/lib/data/beneficiaries/beneficiaryForm";

// The send money form's values and the lists its fields use.

export const CURRENCIES = [
  { code: "NGN", symbol: "₦" },
  { code: "USD", symbol: "$" },
  { code: "GBP", symbol: "£" },
  { code: "EUR", symbol: "€" },
  { code: "GHS", symbol: "₵" },
];
export const symbolOf = (code: string) => CURRENCIES.find((c) => c.code === code)?.symbol ?? "";
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

export const COUNTRY_OPTIONS = (countries as { code: string; name: string; enabled: string }[])
  .filter((c) => c.enabled === "1")
  .map((c) => ({ value: c.code, label: c.name }));

export const address = {
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "",
};
export type AddressValues = typeof address;

export const emptyBeneficiary = (): BeneficiaryFormValues => ({
  type: "INDIVIDUAL",
  firstName: "",
  lastName: "",
  companyName: "",
  alias: "",
  method: "",
  account: emptyAccount(),
  address: { ...address, state: "" },
});

export type TransferValues = {
  /** what the beneficiary is paid to: fields depend on the "to" currency (beneficiaryForm.ts) */
  beneficiary: BeneficiaryFormValues;
  narration: string;
  /** USD only (fullDetails): the beneficiary bank's address and country */
  bank: { address: string; country: string };
  intermediary: { bankName: string; bic: string; accountNumber: string; address: string; country: string };
  /** USD only: who is finally paid, and who pays (on behalf of) */
  creditor: PartyValues;
  debtor: PartyValues;
  sender: AddressValues & { name: string };
};

export type TransferForm = UseFormReturnType<TransferValues>;

export const emptyTransfer = (): TransferValues => ({
  beneficiary: emptyBeneficiary(),
  narration: "",
  bank: { address: "", country: "" },
  intermediary: { bankName: "", bic: "", accountNumber: "", address: "", country: "" },
  creditor: emptyParty(),
  debtor: emptyParty(),
  sender: { ...address, name: "" },
});

/**
 * The form's rules: the beneficiary's fields follow the "to" currency, the
 * narration is required for every currency, and the optional USD sections are
 * checked only once something in them is filled.
 */
export function validateTransfer(
  values: TransferValues,
  receiveCurrency: string | null,
  moreDetails: boolean,
): Record<string, string> {
  const full = !!specFor(receiveCurrency).fullDetails;
  const more = full && moreDetails;
  return {
    ...validateBeneficiary(values.beneficiary, receiveCurrency),
    // required for every currency
    ...(!values.narration.trim()
      ? { narration: "Narration is required" }
      : values.narration.trim().length > NARRATION_MAX
        ? { narration: `Narration must be at most ${NARRATION_MAX} characters` }
        : {}),
    // Sender details (under "More payment details"): address line 1 is required, line 2 optional
    ...(moreDetails && !values.sender.line1.trim() ? { "sender.line1": "Address line 1 is required" } : {}),
    // the optional sections (USD): checked only once something in them is filled
    ...validateExtras({
      bank: full ? values.bank : null,
      intermediary: more ? values.intermediary : null,
      creditor: more ? values.creditor : null,
      debtor: more ? values.debtor : null,
    }),
  };
}

/**
 * How small an amount's text must get to fit its card: by its length as shown
 * ("₦111,111,111,111.00"). Short amounts keep the full size.
 */
export const amountFit = (symbol: string, value: string | number | undefined | null) => {
  const raw = String(value ?? "").replace(/[^\d.]/g, "");
  if (!raw) return undefined;
  const [whole, decimals] = raw.split(".");
  const shown =
    symbol.length + whole.length + Math.floor((whole.length - 1) / 3) + (decimals != null ? decimals.length + 1 : 0);
  return shown <= 11 ? undefined : shown <= 14 ? "md" : shown <= 17 ? "sm" : "xs";
};
