// Beneficiary form: validation and the POST /accounts/beneficiaries body.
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
 * (e.g. "beneficiary.account.iban"). `withAddress`: the address is shown.
 */
export function validateBeneficiary(
  v: BeneficiaryFormValues,
  currency: string | null,
  withAddress: boolean,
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

  // a required address, or an optional one that was started, needs its main parts
  const spec = specFor(currency);
  const started = Object.values(v.address).some((p) => p.trim());
  if (spec.addressRequired || (withAddress && started)) {
    ADDRESS_REQUIRED.forEach((k) => {
      if (!v.address[k].trim())
        at(`address.${k}`, `${ADDRESS_LABEL[k]} is required`);
    });
  }
  return errors;
}

const optional = (v: string) => v.trim() || undefined;

const toBodyAddress = (
  a: Omit<BeneficiaryAddress, "state"> & { state?: string },
): BodyAddress => ({
  line1: a.line1.trim(),
  line2: optional(a.line2),
  city: a.city.trim(),
  state: optional(a.state ?? ""),
  postalCode: a.postalCode.trim(),
  country: a.country,
});

/** Send money's extra beneficiary details; the Beneficiaries page leaves them out. */
export type BeneficiaryExtras = {
  withAddress: boolean;
  intermediary?: { bankName: string; bic: string; country: string } | null;
  ultimateDebtor?:
    ({ name: string } & Omit<BeneficiaryAddress, "state">) | null;
};

/**
 * The POST /accounts/beneficiaries body: type, the names for that type, currency, the
 * method's account details and isFavorite, as in the API samples. With `extras`
 * (send money) the alias, address, intermediary bank and ultimate debtor go too.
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
  const details: Partial<Record<RequestAccountKey, string>> = {};
  method.fields.forEach((f) => {
    const raw = v.account[f.key];
    const value = f.check.kind === "text" ? raw.trim() : cleanCode(raw);
    if (!value) return;
    if (f.key === "iban") details.accountIban = value;
    // the API takes UK sort codes as 20-00-00
    else if (f.key === "sortCode" && /^\d{6}$/.test(value))
      details.sortCode = value.replace(/(\d{2})(?=\d)/g, "$1-");
    else details[f.key] = value;
  });
  // NGN: the bank list gives the code; its name goes with it
  if (details.bankCode && !details.bankName)
    details.bankName = opts.bankNameFor?.(details.bankCode) || undefined;

  const body: BeneficiaryRequest = {
    type: v.type,
    ...(v.type === "COMPANY"
      ? { companyName: v.companyName.trim() }
      : { firstName: v.firstName.trim(), lastName: v.lastName.trim() }),
    currency,
    ...details,
    ...(opts.isFavorite ? { isFavorite: true } : {}),
  };

  const x = opts.extras;
  if (!x) return body;

  body.alias = optional(v.alias);
  const addressGiven =
    (specFor(currency).addressRequired || x.withAddress) &&
    Object.values(v.address).some((p) => p.trim());
  if (addressGiven) body.address = toBodyAddress(v.address);

  const i = x.intermediary;
  if (i && (i.bankName.trim() || i.bic.trim()))
    body.intermediaryBank = {
      swiftBic: cleanCode(i.bic),
      name: i.bankName.trim(),
      country: i.country || undefined,
    };

  const d = x.ultimateDebtor;
  if (d && d.name.trim()) {
    const hasAddress = [d.line1, d.city, d.postalCode].some((p) => p.trim());
    body.ultimateDebtor = {
      name: d.name.trim(),
      ...(hasAddress ? toBodyAddress(d) : {}),
    };
  }
  return body;
}
