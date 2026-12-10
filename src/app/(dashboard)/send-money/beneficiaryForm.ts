import { useEffect, useState } from "react";
import createAxiosInstance from "@/lib/axios";

// Same service as /send-money/* (NEXT_PUBLIC_SEND_MONEY_URL, else accounts v2)
const api = createAxiosInstance("sendMoney");

/**
 * Beneficiary details by the currency the recipient gets: each currency is
 * paid one or more ways ("methods"), and each method collects its own account
 * details. Saved with POST /beneficiaries; the transfer then refers to it.
 */

export type BeneficiaryType = "INDIVIDUAL" | "COMPANY";

/** Every account detail any currency asks for (the keys of `accountDetails`). */
export type AccountKey =
  | "accountNumber"
  | "sortCode"
  | "iban"
  | "routingNumber"
  | "swiftBic"
  | "institutionNumber"
  | "transitNumber"
  | "bsb"
  | "bankCode"
  | "bankName"
  | "walletId"
  | "mobileOperator";

export const ACCOUNT_KEYS: AccountKey[] = [
  "accountNumber",
  "sortCode",
  "iban",
  "routingNumber",
  "swiftBic",
  "institutionNumber",
  "transitNumber",
  "bsb",
  "bankCode",
  "bankName",
  "walletId",
  "mobileOperator",
];

export type AccountValues = Record<AccountKey, string>;
export const emptyAccount = (): AccountValues =>
  Object.fromEntries(ACCOUNT_KEYS.map((k) => [k, ""])) as AccountValues;

type Check =
  | { kind: "digits"; min: number; max?: number }
  | { kind: "iban" }
  | { kind: "bic" }
  | { kind: "text" };

export type AccountField = {
  key: AccountKey;
  label: string;
  check: Check;
  /** how it's entered: a plain input, the NGN bank list, or the mobile operator list */
  input?: "text" | "ngnBank" | "operator";
};

export type PaymentMethod = { id: string; label: string; fields: AccountField[] };

export type CurrencySpec = {
  methods: PaymentMethod[];
  /** the beneficiary's address must be given (else it's optional) */
  addressRequired: boolean;
};

const BANK_NAME: AccountField = { key: "bankName", label: "Bank name", check: { kind: "text" } };
const IBAN: AccountField = { key: "iban", label: "IBAN", check: { kind: "iban" } };
const SWIFT: AccountField = { key: "swiftBic", label: "SWIFT/BIC", check: { kind: "bic" } };
const account = (min: number, max = min): AccountField => ({
  key: "accountNumber",
  label: "Account number",
  check: { kind: "digits", min, max },
});

const ibanMethod: PaymentMethod = { id: "iban", label: "IBAN", fields: [IBAN, BANK_NAME] };

export const CURRENCY_SPECS: Record<string, CurrencySpec> = {
  NGN: {
    addressRequired: false,
    methods: [
      {
        id: "bank",
        label: "Bank account",
        fields: [
          account(10),
          // bankCode + bankName, picked from the NGN bank list
          { key: "bankCode", label: "Bank", check: { kind: "text" }, input: "ngnBank" },
        ],
      },
    ],
  },
  GBP: {
    addressRequired: false,
    methods: [
      {
        id: "sortCode",
        label: "Sort code",
        fields: [
          account(8),
          { key: "sortCode", label: "Sort code", check: { kind: "digits", min: 6 } },
          BANK_NAME,
        ],
      },
      ibanMethod,
    ],
  },
  EUR: { addressRequired: false, methods: [ibanMethod] },
  USD: {
    addressRequired: true,
    methods: [
      {
        id: "routing",
        label: "Routing number",
        fields: [
          account(4, 17),
          { key: "routingNumber", label: "Routing number (ABA)", check: { kind: "digits", min: 9 } },
          BANK_NAME,
        ],
      },
      { id: "swift", label: "SWIFT", fields: [{ ...account(4, 34), check: { kind: "text" } }, SWIFT, BANK_NAME] },
      ibanMethod,
    ],
  },
  CAD: {
    addressRequired: true,
    methods: [
      {
        id: "bank",
        label: "Bank account",
        fields: [
          account(7, 12),
          { key: "institutionNumber", label: "Institution number", check: { kind: "digits", min: 3 } },
          { key: "transitNumber", label: "Transit number", check: { kind: "digits", min: 5 } },
          BANK_NAME,
        ],
      },
    ],
  },
  AUD: {
    addressRequired: true,
    methods: [
      {
        id: "bsb",
        label: "BSB",
        fields: [
          { key: "bsb", label: "BSB", check: { kind: "digits", min: 6 } },
          account(5, 10),
          BANK_NAME,
        ],
      },
    ],
  },
  AED: { addressRequired: true, methods: [ibanMethod] },
  GHS: {
    addressRequired: false,
    methods: [
      {
        id: "mobileMoney",
        label: "Mobile money",
        fields: [
          { key: "walletId", label: "Wallet number", check: { kind: "digits", min: 9, max: 15 } },
          { key: "mobileOperator", label: "Mobile operator", check: { kind: "text" }, input: "operator" },
        ],
      },
    ],
  },
};

/** A currency without its own rules: account number + SWIFT, like an international wire. */
const FALLBACK_SPEC: CurrencySpec = {
  addressRequired: false,
  methods: [{ id: "swift", label: "SWIFT", fields: [{ ...account(4, 34), check: { kind: "text" } }, SWIFT, BANK_NAME] }],
};

/** Beneficiaries can only be added for currencies with their own rules above. */
export const canAddBeneficiary = (currency: string | null | undefined) =>
  !!currency && currency in CURRENCY_SPECS;

export const specFor = (currency: string | null | undefined) =>
  (currency && CURRENCY_SPECS[currency]) || FALLBACK_SPEC;

export const methodFor = (currency: string | null | undefined, methodId: string) => {
  const spec = specFor(currency);
  return spec.methods.find((m) => m.id === methodId) ?? spec.methods[0];
};

/** GHS mobile money networks. */
export const MOBILE_OPERATORS = ["MTN", "Telecel", "AirtelTigo"];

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
  if (c.kind === "iban" && !/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return "Enter a valid IBAN";
  if (c.kind === "bic" && !/^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(v))
    return "SWIFT/BIC must be 8 or 11 letters and numbers";
  return null;
}

export type BeneficiaryAddress = {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

export type BeneficiaryFormValues = {
  type: BeneficiaryType;
  firstName: string;
  lastName: string;
  companyName: string;
  alias: string;
  method: string;
  account: AccountValues;
  address: BeneficiaryAddress;
};

/** The name shown for the beneficiary: "First Last" or the company name. */
export const beneficiaryDisplayName = (v: BeneficiaryFormValues) =>
  v.type === "COMPANY"
    ? v.companyName.trim()
    : [v.firstName.trim(), v.lastName.trim()].filter(Boolean).join(" ");

const ADDRESS_REQUIRED: (keyof BeneficiaryAddress)[] = ["line1", "city", "postalCode", "country"];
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
  prefix = "beneficiary"
): Record<string, string> {
  const errors: Record<string, string> = {};
  const at = (path: string, message: string) => (errors[`${prefix}.${path}`] = message);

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
      if (!v.address[k].trim()) at(`address.${k}`, `${ADDRESS_LABEL[k]} is required`);
    });
  }
  return errors;
}

type BodyAddress = {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
};

/** POST /beneficiaries body. */
export type BeneficiaryRequest = {
  currency: string;
  type: BeneficiaryType;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  alias?: string;
  accountDetails: Partial<Record<AccountKey, string>>;
  address?: BodyAddress;
  intermediaryBank?: { swiftBic: string; name: string; address?: string; country?: string };
  ultimateDebtor?: { name: string } & Partial<BodyAddress>;
};

const optional = (v: string) => v.trim() || undefined;

const toBodyAddress = (a: Omit<BeneficiaryAddress, "state"> & { state?: string }): BodyAddress => ({
  line1: a.line1.trim(),
  line2: optional(a.line2),
  city: a.city.trim(),
  state: optional(a.state ?? ""),
  postalCode: a.postalCode.trim(),
  country: a.country,
});

/**
 * The POST /beneficiaries body, shaped like the API samples: only the method's
 * account details, names for the beneficiary type, and the address when given.
 */
export function beneficiaryRequest(
  v: BeneficiaryFormValues,
  currency: string,
  opts: {
    withAddress: boolean;
    bankNameFor?: (bankCode: string) => string;
    intermediary?: { bankName: string; bic: string; country: string } | null;
    ultimateDebtor?: ({ name: string } & Omit<BeneficiaryAddress, "state">) | null;
  }
): BeneficiaryRequest {
  const method = methodFor(currency, v.method);
  const accountDetails: Partial<Record<AccountKey, string>> = {};
  method.fields.forEach((f) => {
    const raw = v.account[f.key];
    accountDetails[f.key] = f.check.kind === "text" ? raw.trim() : cleanCode(raw);
  });
  // NGN: the bank list gives the code; its name goes with it
  if (accountDetails.bankCode && !accountDetails.bankName)
    accountDetails.bankName = opts.bankNameFor?.(accountDetails.bankCode) || undefined;

  const addressGiven =
    (specFor(currency).addressRequired || opts.withAddress) &&
    Object.values(v.address).some((p) => p.trim());

  const body: BeneficiaryRequest = {
    currency,
    type: v.type,
    ...(v.type === "COMPANY"
      ? { companyName: v.companyName.trim() }
      : { firstName: v.firstName.trim(), lastName: v.lastName.trim() }),
    alias: optional(v.alias),
    accountDetails,
    address: addressGiven ? toBodyAddress(v.address) : undefined,
  };

  const i = opts.intermediary;
  if (i && (i.bankName.trim() || i.bic.trim()))
    body.intermediaryBank = {
      swiftBic: cleanCode(i.bic),
      name: i.bankName.trim(),
      country: i.country || undefined,
    };

  const d = opts.ultimateDebtor;
  if (d && d.name.trim()) {
    const hasAddress = [d.line1, d.city, d.postalCode].some((p) => p.trim());
    body.ultimateDebtor = { name: d.name.trim(), ...(hasAddress ? toBodyAddress(d) : {}) };
  }
  return body;
}

/** Saves the beneficiary (POST /beneficiaries) and returns its id. */
export async function saveBeneficiary(body: BeneficiaryRequest): Promise<string> {
  const { data } = await api.post<{ data?: Record<string, unknown> }>("/beneficiaries", body);
  const saved = (data?.data ?? data) as Record<string, unknown>;
  const nested = saved?.beneficiary as Record<string, unknown> | undefined;
  const id = saved?.id ?? nested?.id ?? saved?.beneficiaryId;
  if (typeof id !== "string" || !id) throw new Error("The beneficiary was saved without an id");
  return id;
}

// NGN bank list. The path isn't confirmed yet: change it here.
const NGN_BANKS_ENDPOINT = "/send-money/banks";

export type NgnBank = { code: string; name: string };

/** The NGN banks for the bank picker, fetched once when NGN is the "to" currency. */
export function useNgnBanks(enabled: boolean) {
  const [banks, setBanks] = useState<NgnBank[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || banks.length) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .get<{ data: unknown }>(NGN_BANKS_ENDPOINT, { params: { currency: "NGN" } })
      .then(({ data }) => {
        if (cancelled) return;
        const raw = data?.data as unknown;
        const list = (
          Array.isArray(raw) ? raw : ((raw as { banks?: unknown[]; data?: unknown[] })?.banks ?? (raw as { data?: unknown[] })?.data ?? [])
        ) as Record<string, unknown>[];
        const read = (b: Record<string, unknown>, ...keys: string[]) => {
          for (const k of keys) if (typeof b[k] === "string" && b[k]) return b[k] as string;
          return "";
        };
        setBanks(
          list
            .map((b) => ({ code: read(b, "bankCode", "code"), name: read(b, "bankName", "name") }))
            .filter((b) => b.code && b.name)
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      })
      .catch(() => !cancelled && setError("Couldn't load the banks"))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [enabled, banks.length]);

  return { banks, loading, error };
}
