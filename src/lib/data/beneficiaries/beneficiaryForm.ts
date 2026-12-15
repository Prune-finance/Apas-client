// Beneficiary form: validation and the POST /beneficiaries body.
import {
  ACCOUNT_KEYS,
  account,
  methodFor,
  specFor,
} from "./accountFields";
import {
  AccountField,
  AccountKey,
  RequestAccountKey,
  AccountValues,
  BeneficiaryAddress,
  BeneficiaryFormValues,
  BeneficiaryRequest,
  BodyAddress,
  BodyParty,
} from "./types";

export const emptyAccount = (): AccountValues =>
  Object.fromEntries(ACCOUNT_KEYS.map((k) => [k, ""])) as AccountValues;

/** Spaces and dashes go; codes are upper case ("60-16-13" → "601613", "gb29 nwbk…" → "GB29NWBK…"). */
export const cleanCode = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();

/** Why a value is wrong for its field, or null. Empty values are "required". */
export function checkField(field: AccountField, raw: string): string | null {
  const v = field.check.kind === "text" ? raw.trim() : cleanCode(raw);
  if (!v) return `${field.label} is required`;
  const c = field.check;
  if (c.kind === "digits") {
    if (!/^\d+$/.test(v)) return `${field.label} must be digits only`;
    const max = c.max ?? c.min;
    if (v.length < c.min || v.length > max)
      return c.min === max
        ? `${field.label} must be ${c.min} digits`
        : `${field.label} must be ${c.min} to ${max} digits`;
  }
  if (c.kind === "iban" && !/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v))
    return "Enter a valid IBAN";
  if (c.kind === "bic" && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v))
    return "SWIFT/BIC must be 8 or 11 letters and numbers";
  return null;
}

/** The name shown for the beneficiary: "First Last" or the company name. */
export const beneficiaryDisplayName = (v: BeneficiaryFormValues) =>
  v.type === "COMPANY"
    ? v.companyName.trim()
    : [v.firstName.trim(), v.lastName.trim()].filter(Boolean).join(" ");

const ADDRESS_REQUIRED: (keyof BeneficiaryAddress)[] = [
  "line1",
  "city",
  "postalCode",
  "country",
];

const ADDRESS_LABEL: Record<keyof BeneficiaryAddress, string> = {
  line1: "Address line 1",
  line2: "Address line 2",
  city: "City",
  state: "State",
  postalCode: "Postal code",
  country: "Country",
};

/**
 * The beneficiary's form errors, keyed by input path under `prefix`
 * (e.g. "beneficiary.account.iban"). The address is checked where the
 * currency asks for it.
 */
export function validateBeneficiary(
  v: BeneficiaryFormValues,
  currency: string | null,
  prefix = "beneficiary",
): Record<string, string> {
  const errors: Record<string, string> = {};
  const at = (path: string, message: string) =>
    (errors[`${prefix}.${path}`] = message);

  if (v.type === "COMPANY") {
    if (!v.companyName.trim()) at("companyName", "Company name is required");
  } else {
    if (!v.firstName.trim()) at("firstName", "First name is required");
    if (!v.lastName.trim()) at("lastName", "Last name is required");
  }

  methodFor(currency, v.method).fields.forEach((f) => {
    const error = checkField(f, v.account[f.key]);
    if (error) at(`account.${f.key}`, error);
  });

  if (specFor(currency).addressRequired) {
    ADDRESS_REQUIRED.forEach((k) => {
      if (!v.address[k].trim())
        at(`address.${k}`, `${ADDRESS_LABEL[k]} is required`);
    });
  }
  return errors;
}

const optional = (v: string | undefined) => v?.trim() || undefined;

const toBodyAddress = (
  a: Omit<BeneficiaryAddress, "state"> & { state?: string },
): BodyAddress => ({
  line1: a.line1.trim(),
  line2: optional(a.line2),
  city: a.city.trim(),
  state: optional(a.state),
  postalCode: a.postalCode.trim(),
  country: a.country,
});

/** A name and an address, as the form keeps them. */
export type PartyValues = { name: string } & Omit<BeneficiaryAddress, "state">;

export const emptyParty = (): PartyValues => ({
  name: "",
  line1: "",
  line2: "",
  city: "",
  postalCode: "",
  country: "",
});

/** The extra USD details (CurrencySpec.fullDetails), all optional. */
export type BeneficiaryExtras = {
  bank?: { address: string; country: string } | null;
  intermediary?: {
    bankName: string;
    bic: string;
    address?: string;
    country: string;
  } | null;
  ultimateCreditor?: PartyValues | null;
  ultimateDebtor?: PartyValues | null;
};

const toBodyParty = (p: PartyValues): BodyParty | undefined => {
  if (!p.name.trim()) return undefined;
  return {
    name: p.name.trim(),
    line1: optional(p.line1),
    line2: optional(p.line2),
    city: optional(p.city),
    postalCode: optional(p.postalCode),
    country: p.country || undefined,
  };
};

/**
 * The POST /beneficiaries body: type, the names for that type, currency, the
 * method's account details, the alias, and the address where the currency
 * asks for it. For USD (fullDetails) the `extras` filled in go too.
 */
export function beneficiaryRequest(
  v: BeneficiaryFormValues,
  currency: string,
  opts: {
    bankNameFor?: (bankCode: string) => string;
    isFavorite?: boolean;
    extras?: BeneficiaryExtras;
  } = {},
): BeneficiaryRequest {
  const method = methodFor(currency, v.method);
  const spec = specFor(currency);
  const details: Partial<Record<RequestAccountKey, string>> = {};
  method.fields.forEach((f) => {
    const raw = v.account[f.key];
    const value = f.check.kind === "text" ? raw.trim() : cleanCode(raw);
    if (!value) return;
    if (f.key === "iban") details.accountIban = value;
    else details[f.key] = value;
  });
  // NGN: the bank list gives the code; its name goes with it
  if (details.bankCode && !details.bankName)
    details.bankName =
      opts.bankNameFor?.(details.bankCode) ||
      v.account.bankName.trim() ||
      undefined;

  const body: BeneficiaryRequest = {
    currency,
    type: v.type,
    ...(v.type === "COMPANY"
      ? { companyName: v.companyName.trim() }
      : { firstName: v.firstName.trim(), lastName: v.lastName.trim() }),
    ...details,
    ...(optional(v.alias) ? { alias: v.alias.trim() } : {}),
    ...(opts.isFavorite ? { isFavorite: true } : {}),
  };
  if (spec.addressRequired) body.address = toBodyAddress(v.address);

  const x = opts.extras;
  if (!spec.fullDetails || !x) return body;

  if (x.bank && (x.bank.address.trim() || x.bank.country))
    body.bank = {
      address: optional(x.bank.address),
      country: x.bank.country || undefined,
    };

  const i = x.intermediary;
  if (i && (i.bankName.trim() || i.bic.trim()))
    body.intermediaryBank = {
      swiftBic: cleanCode(i.bic),
      name: i.bankName.trim(),
      address: optional(i.address),
      country: i.country || undefined,
    };

  const creditor = x.ultimateCreditor && toBodyParty(x.ultimateCreditor);
  if (creditor) body.ultimateCreditor = creditor;
  const debtor = x.ultimateDebtor && toBodyParty(x.ultimateDebtor);
  if (debtor) body.ultimateDebtor = debtor;
  return body;
}
