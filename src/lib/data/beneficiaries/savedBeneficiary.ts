// A saved beneficiary: display helpers, and filling the form from one.
import { specFor } from "./accountFields";
import {
  AccountKey,
  BeneficiaryFormValues,
  NgnBank,
  SavedBeneficiary,
} from "./types";
import { emptyAccount } from "./beneficiaryForm";

/** "Odafe David" or the company name, falling back to the alias. */
/** The beneficiary's currency code: `currency`, or `Currency.symbol` in older responses. */
export const savedCurrency = (b: SavedBeneficiary | null | undefined) =>
  (b?.currency || b?.Currency?.symbol || "").toUpperCase();

export const savedName = (b: SavedBeneficiary) =>
  (b.type === "COMPANY"
    ? b.companyName
    : [b.firstName, b.lastName].filter(Boolean).join(" ")) ||
  b.companyName ||
  b.alias ||
  "Beneficiary";

/** "OD" for Odafe David, "AS" for Acme Supplies */
export const savedInitials = (b: SavedBeneficiary) =>
  savedName(b)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** "1272883728119 - Standard Bank" (the IBAN or wallet when there's no account number) */
export const savedAccountLine = (b: SavedBeneficiary) => {
  const account = b.accountNumber || b.accountIban || b.walletId || "";
  const bank = b.bankName || b.mobileOperator || "";
  return [account, bank].filter(Boolean).join(" - ");
};

const text = (v: unknown) =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : "";

/**
 * The form values for a saved beneficiary, for the given "to" currency: the
 * payment method is the first one whose fields the record fills.
 */
export function savedToForm(
  b: SavedBeneficiary,
  currency: string,
  ngnBanks: NgnBank[] = [],
): { values: BeneficiaryFormValues; hasAddress: boolean } {
  const account = emptyAccount();
  const source: Record<AccountKey, unknown> = {
    accountNumber: b.accountNumber,
    sortCode: b.sortCode,
    iban: b.accountIban ?? b.iban,
    routingNumber: b.routingNumber,
    swiftBic: b.swiftBic,
    institutionNumber: b.institutionNumber,
    transitNumber: b.transitNumber,
    bsb: b.bsb,
    bankCode: b.bankCode,
    bankName: b.bankName,
    walletId: b.walletId,
    mobileOperator: b.mobileOperator,
  };
  (Object.keys(source) as AccountKey[]).forEach(
    (k) => (account[k] = text(source[k])),
  );

  // NGN: the bank list is keyed by code; find it by name when the record has none
  if (currency === "NGN" && !account.bankCode && account.bankName) {
    const name = account.bankName.toLowerCase();
    account.bankCode =
      ngnBanks.find((bank) => bank.name.toLowerCase() === name)?.code ?? "";
  }

  const methods = specFor(currency).methods;
  const method =
    methods.find((m) => m.fields.every((f) => account[f.key])) ??
    methods.find((m) =>
      m.fields.some((f) => f.key !== "bankName" && account[f.key]),
    ) ??
    methods[0];

  // USD: one field holds the SWIFT/BIC or the routing number; a record with
  // only a routing number shows it there
  if (
    !account.swiftBic &&
    account.routingNumber &&
    method.fields.some((f) => f.key === "swiftBic" && f.check.kind === "bicOrRouting")
  )
    account.swiftBic = account.routingNumber;

  // the address: structured when the API gives one, else the one-line holder address
  const structured = (b.address ?? null) as Record<string, unknown> | null;
  const address = structured
    ? {
        line1: text(structured.line1 ?? structured.addressLine1),
        line2: text(structured.line2 ?? structured.addressLine2),
        city: text(structured.city),
        state: text(structured.state ?? structured.region),
        postalCode: text(structured.postalCode ?? structured.postcode),
        country: text(structured.country) || text(b.countryCode),
      }
    : {
        line1: text(b.accountHolderAddress),
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        country: b.accountHolderAddress ? text(b.countryCode) : "",
      };

  return {
    values: {
      type: b.type === "COMPANY" ? "COMPANY" : "INDIVIDUAL",
      firstName: text(b.firstName),
      lastName: text(b.lastName),
      companyName: text(b.companyName),
      alias: text(b.alias),
      method: method.id,
      account,
      address,
    },
    hasAddress: !!address.line1,
  };
}
