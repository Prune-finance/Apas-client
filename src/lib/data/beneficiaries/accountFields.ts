// Which account details each currency asks for, and how they're checked.
import {
  AccountField,
  AccountKey,
  BankScheme,
  CurrencySpec,
  PaymentMethod,
} from "./types";

export const bankSchemeFor = (
  currency: string,
  methodId: string,
): BankScheme | null =>
  currency === "EUR" && methodId === "iban"
    ? "IBAN"
    : currency === "GBP" && methodId === "sortCode"
      ? "SORT_CODE"
      : currency === "USD" && methodId === "bank"
        ? "SWIFT"
        : null;

/** The fields that start the check, where its loader / tick is shown. */
export const BANK_TRIGGER: Record<BankScheme, AccountKey> = {
  IBAN: "iban",
  SORT_CODE: "accountNumber",
  SWIFT: "swiftBic",
};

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

// Required or not, per GET /beneficiaries/requirements: bankName is OPTIONAL for
// every currency; the method's account fields are REQUIRED (ONE_OF: the chosen
// method's fields are needed).
const BANK_NAME: AccountField = {
  key: "bankName",
  label: "Bank name",
  check: { kind: "text" },
  optional: true,
};

const IBAN: AccountField = {
  key: "iban",
  label: "IBAN",
  check: { kind: "iban" },
};

const SWIFT: AccountField = {
  key: "swiftBic",
  label: "SWIFT/BIC",
  check: { kind: "bic" },
};

export const account = (min: number, max = min): AccountField => ({
  key: "accountNumber",
  label: "Account number",
  check: { kind: "digits", min, max },
});

const ibanMethod: PaymentMethod = {
  id: "iban",
  label: "IBAN",
  fields: [IBAN, BANK_NAME],
};

/** GBP: an 8-digit account number and a 6-digit sort code (the only GBP method). */
export const GBP_SORT_CODE: PaymentMethod = {
  id: "sortCode",
  label: "Sort code",
  fields: [
    account(8),
    { key: "sortCode", label: "Sort code", check: { kind: "digits", min: 6 } },
    BANK_NAME,
  ],
};

/**
 * Per currency: the ways to pay and their fields. `addressRequired`: the
 * beneficiary's address is asked for (other currencies don't show it).
 * `fullDetails`: the bank's address, intermediary bank, ultimate creditor and
 * ultimate debtor can be added too.
 */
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
          {
            key: "bankCode",
            label: "Bank",
            check: { kind: "text" },
            input: "ngnBank",
          },
        ],
      },
    ],
  },
  // GBP: sort code + account number only (no IBAN)
  GBP: { addressRequired: false, methods: [GBP_SORT_CODE] },
  // EUR: the BIC is required with the IBAN (both go to the bank check)
  EUR: {
    addressRequired: false,
    methods: [{ ...ibanMethod, fields: [IBAN, SWIFT, BANK_NAME] }],
  },
  // USD: one way to pay (no payment method to pick).
  // - "SWIFT/BIC or Routing Number" is required: letters and numbers are sent as
  //   swiftBic, digits only as routingNumber (see bankCodeKey)
  // - account number and IBAN are each optional, but one of them is needed;
  //   once the SWIFT/BIC is filled, the IBAN is optional and the account number is needed
  USD: {
    addressRequired: true,
    fullDetails: true,
    methods: [
      {
        id: "bank",
        label: "Bank account",
        fields: [
          {
            key: "swiftBic",
            label: "SWIFT/BIC or Routing Number",
            check: { kind: "bicOrRouting" },
          },
          // accountNumber: ^\d{4,17}$ for USD
          { ...account(4, 17), optional: true },
          { ...IBAN, optional: true },
          BANK_NAME,
        ],
        oneOf: {
          keys: ["accountNumber", "iban"],
          message: "Enter an account number or IBAN",
          // with a SWIFT/BIC or routing number, the IBAN isn't needed: the account number is
          whenFilled: {
            key: "swiftBic",
            require: "accountNumber",
            message: "Account number is required",
          },
        },
      },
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
          {
            key: "institutionNumber",
            label: "Institution number",
            check: { kind: "digits", min: 3 },
          },
          {
            key: "transitNumber",
            label: "Transit number",
            check: { kind: "digits", min: 5 },
          },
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
          account(4, 10),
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
          {
            key: "walletId",
            label: "Wallet number",
            // 9 to 15 digits; a leading + is fine
            check: { kind: "digits", min: 9, max: 15, leadingPlus: true },
          },
          {
            key: "mobileOperator",
            label: "Mobile operator",
            check: { kind: "text" },
            input: "operator",
            optional: true,
          },
        ],
      },
    ],
  },
};

/** A currency without its own rules: account number + SWIFT, like an international wire. */
const FALLBACK_SPEC: CurrencySpec = {
  addressRequired: false,
  methods: [
    {
      id: "swift",
      label: "SWIFT",
      fields: [
        { ...account(4, 34), check: { kind: "text" } },
        SWIFT,
        BANK_NAME,
      ],
    },
  ],
};

/** Currencies whose rules are above but that can't take new beneficiaries for now. */
const BENEFICIARY_UNAVAILABLE = ["NGN"];

/**
 * Beneficiaries can only be added for currencies with their own rules above,
 * and not for the ones switched off in BENEFICIARY_UNAVAILABLE.
 */
export const canAddBeneficiary = (currency: string | null | undefined) =>
  !!currency && currency in CURRENCY_SPECS && !BENEFICIARY_UNAVAILABLE.includes(currency.toUpperCase());

export const specFor = (currency: string | null | undefined) =>
  (currency && CURRENCY_SPECS[currency]) || FALLBACK_SPEC;

export const methodFor = (
  currency: string | null | undefined,
  methodId: string,
) => {
  const spec = specFor(currency);
  return spec.methods.find((m) => m.id === methodId) ?? spec.methods[0];
};

/** GHS mobile money networks. */
export const MOBILE_OPERATORS = ["MTN", "Telecel", "AirtelTigo"];
