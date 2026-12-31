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

/** The most characters a first or last name can have. */
export const NAME_MAX = 25;

/** The most characters a payment's narration can have. */
export const NARRATION_MAX = 25;

/** Spaces and dashes go; codes are upper case ("60-16-13" → "601613", "gb29 nwbk…" → "GB29NWBK…"). */
export const cleanCode = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();

/**
 * What a digits-only field keeps of what's typed: digits only (and a leading
 * "+" where allowed), at most its maximum length. Other fields are left as typed.
 */
export function typedValue(field: AccountField, raw: string): string {
  const c = field.check;
  if (c.kind !== "digits") return raw;
  const plus = c.leadingPlus && raw.trim().startsWith("+") ? "+" : "";
  return plus + raw.replace(/\D/g, "").slice(0, c.max ?? c.min);
}

/** Why a value is wrong for its field, or null. Empty is fine only for optional fields. */
export function checkField(field: AccountField, raw: string): string | null {
  let v = field.check.kind === "text" ? raw.trim() : cleanCode(raw);
  if (!v) return field.optional ? null : `${field.label} is required`;
  const c = field.check;
  if (c.kind === "digits") {
    if (c.leadingPlus) v = v.replace(/^\+/, "");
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
  if (c.kind === "bicOrRouting") {
    if (/^\d+$/.test(v)) {
      if (v.length !== 9) return "Routing number must be 9 digits";
    } else if (!/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v))
      return "Enter a SWIFT/BIC (8 or 11 letters and numbers) or a 9-digit routing number";
  }
  return null;
}

/**
 * Where a "SWIFT/BIC or Routing Number" value is sent: digits only → the
 * routing number, letters and numbers → the SWIFT/BIC.
 */
export const bankCodeKey = (value: string): "routingNumber" | "swiftBic" =>
  /^\d+$/.test(cleanCode(value)) ? "routingNumber" : "swiftBic";

/** The name shown for the beneficiary: "First Last" or the company name. */
export const beneficiaryDisplayName = (v: BeneficiaryFormValues) =>
  v.type === "COMPANY"
    ? v.companyName.trim()
    : [v.firstName.trim(), v.lastName.trim()].filter(Boolean).join(" ");

/** Beneficiary address: line1, city and country are required; line2, state and postal code aren't. */
export const ADDRESS_REQUIRED: (keyof BeneficiaryAddress)[] = [
  "line1",
  "city",
  "country",
];

/** Whether an address field gets the asterisk. */
export const addressFieldRequired = (k: keyof BeneficiaryAddress) =>
  ADDRESS_REQUIRED.includes(k);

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
    else if (v.firstName.trim().length > NAME_MAX)
      at("firstName", `First name must be at most ${NAME_MAX} characters`);
    if (!v.lastName.trim()) at("lastName", "Last name is required");
    else if (v.lastName.trim().length > NAME_MAX)
      at("lastName", `Last name must be at most ${NAME_MAX} characters`);
  }

  const method = methodFor(currency, v.method);
  method.fields.forEach((f) => {
    const error = checkField(f, v.account[f.key]);
    if (error) at(`account.${f.key}`, error);
  });
  // e.g. USD: account number or IBAN (either will do, but not neither)
  // (USD: once the SWIFT/BIC is filled, the IBAN is optional and the account number is needed)
  const oneOf = method.oneOf;
  if (oneOf?.whenFilled && v.account[oneOf.whenFilled.key].trim()) {
    const { require, message } = oneOf.whenFilled;
    if (!v.account[require].trim()) at(`account.${require}`, message);
  } else if (oneOf && oneOf.keys.every((k) => !v.account[k].trim()))
    oneOf.keys.forEach((k) => at(`account.${k}`, oneOf.message));

  if (specFor(currency).addressRequired) {
    ADDRESS_REQUIRED.forEach((k) => {
      if (!v.address[k].trim())
        at(`address.${k}`, `${ADDRESS_LABEL[k]} is required`);
    });
  }
  return errors;
}

const optional = (v: string | undefined) => v?.trim() || undefined;

const BIC = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
/** A US intermediary (Fedwire) can be named by its 9-digit ABA routing number instead */
const ROUTING = /^\d{9}$/;
const filled = (o: Record<string, string | undefined>) =>
  Object.values(o).some((x) => !!x?.trim());

/**
 * The optional sections' own rules (GET /beneficiaries/requirements), keyed by
 * input path. Each section may be left empty; once anything in it is filled:
 * - bank: address and country are both required
 * - intermediary bank: its SWIFT/BIC or routing number is required (name, address, country aren't)
 * - ultimate creditor / debtor: the name is required
 * Pass a section as null to skip it (e.g. "More details" is off).
 */
export function validateExtras(x: {
  bank?: { address: string; country: string } | null;
  intermediary?: Record<string, string> & { bic: string } | null;
  creditor?: PartyValues | null;
  debtor?: PartyValues | null;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (x.bank && filled(x.bank)) {
    if (!x.bank.address.trim()) errors["bank.address"] = "Bank address is required with the bank country";
    if (!x.bank.country) errors["bank.country"] = "Bank country is required with the bank address";
  }
  if (x.intermediary && filled(x.intermediary)) {
    const bic = cleanCode(x.intermediary.bic);
    if (!bic) errors["intermediary.bic"] = "Intermediary SWIFT/BIC or routing number is required";
    else if (!BIC.test(bic) && !ROUTING.test(bic))
      errors["intermediary.bic"] = "Enter a SWIFT/BIC (8 or 11 letters and numbers) or a 9-digit routing number";
  }
  (["creditor", "debtor"] as const).forEach((k) => {
    const p = x[k];
    if (p && filled(p) && !p.name.trim())
      errors[`${k}.name`] = `Ultimate ${k} name is required`;
  });
  return errors;
}

const toBodyAddress = (
  a: Omit<BeneficiaryAddress, "state"> & { state?: string },
): BodyAddress => ({
  line1: a.line1.trim(),
  line2: optional(a.line2),
  city: a.city.trim(),
  state: optional(a.state),
  postalCode: optional(a.postalCode),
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
    // USD: digits only → routingNumber, else swiftBic
    else if (f.check.kind === "bicOrRouting") details[bankCodeKey(value)] = value;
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
  if (i && i.bic.trim())
    body.intermediaryBank = {
      swiftBic: cleanCode(i.bic),
      name: optional(i.bankName),
      address: optional(i.address),
      country: i.country || undefined,
    };

  const creditor = x.ultimateCreditor && toBodyParty(x.ultimateCreditor);
  if (creditor) body.ultimateCreditor = creditor;
  const debtor = x.ultimateDebtor && toBodyParty(x.ultimateDebtor);
  if (debtor) body.ultimateDebtor = debtor;
  return body;
}
