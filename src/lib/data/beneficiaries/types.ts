// Beneficiaries: form, saved beneficiary and bank check shapes.
import { account } from "./accountFields";

/** Bank found from the beneficiary details (Figma 16007:181884). */
export type ResolvedBank = {
  name: string;
  address: string;
  /** payment rail, e.g. "SEPA" (EUR) */
  rail: string;
  bic: string;
  iban: string;
  /** the bank's country, e.g. "DE" */
  countryCode: string;
};

/**
 * Which details are sent for the currency and payment method:
 * EUR → IBAN + BIC (both required), GBP sort code → account number + sort code.
 * Other currencies and methods aren't validated.
 */
// USD: SWIFT/BIC + account number, or SWIFT/BIC + IBAN
export type BankScheme = "IBAN" | "SORT_CODE" | "SWIFT";

export type EurResult = {
  swiftCodes: string;
  bankName: string;
  bankBranch: string;
  address: string;
  city: string;
  state: string;
  country: string;
  countryCode: string;
  zipCode: string;
  supportPaymentMethod: string;
};

export type GbpResult = {
  bankBic: string;
  iban: string;
  accountSortCode: string;
  accountNumber: string;
  bankName: string;
  bankTown: string;
  bankAddress: string;
};

export type BankCheck = {
  // waiting: the details look complete, but typing may not have stopped yet
  status: "idle" | "waiting" | "validating" | "valid" | "invalid";
  bank: ResolvedBank | null;
  /** errors from the API, on the form field they belong to */
  fieldErrors: Partial<Record<AccountKey, string>>;
  /** an error not tied to one field */
  message: string | null;
};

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

export type AccountValues = Record<AccountKey, string>;

type Check =
  | { kind: "digits"; min: number; max?: number; leadingPlus?: boolean }
  | { kind: "iban" }
  | { kind: "bic" }
  /** USD: a SWIFT/BIC (letters and numbers) or a 9-digit ABA routing number (digits only) */
  | { kind: "bicOrRouting" }
  | { kind: "text" };

export type AccountField = {
  key: AccountKey;
  label: string;
  check: Check;
  /** how it's entered: a plain input, the NGN bank list, or the mobile operator list */
  input?: "text" | "ngnBank" | "operator";
  /** OPTIONAL in GET /beneficiaries/requirements: may be left empty, no asterisk */
  optional?: boolean;
};

export type PaymentMethod = {
  id: string;
  label: string;
  fields: AccountField[];
  /** at least one of these (optional) fields must be filled, e.g. USD account number or IBAN */
  oneOf?: {
    keys: AccountKey[];
    message: string;
    /** once `key` is filled, only `require` is needed (e.g. USD: SWIFT given, IBAN is optional) */
    whenFilled?: { key: AccountKey; require: AccountKey; message: string };
  };
};

export type CurrencySpec = {
  methods: PaymentMethod[];
  /** the beneficiary's address must be given (else it isn't asked for) */
  addressRequired: boolean;
  /** bank address, intermediary bank, ultimate creditor and debtor can be added (USD) */
  fullDetails?: boolean;
};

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

export type BodyAddress = {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
};

/** Account detail keys as the save endpoint names them (IBAN is `accountIban`). */
export type RequestAccountKey = Exclude<AccountKey, "iban"> | "accountIban";

/** A party paid for or on behalf of: a name and an address, flat. */
export type BodyParty = { name: string } & Partial<Omit<BodyAddress, "state">>;

/**
 * POST /beneficiaries body. The account details sit at the top level, e.g.
 * NGN { accountNumber, bankCode, bankName }, GBP { accountIban, bankName },
 * EUR { accountIban, swiftBic, bankName }, USD { accountNumber, routingNumber |
 * swiftBic, bankName, address }. Only USD adds bank, intermediaryBank,
 * ultimateCreditor and ultimateDebtor.
 */
export type BeneficiaryRequest = {
  currency: string;
  type: BeneficiaryType;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  isFavorite?: boolean;
  alias?: string;
  /** only for currencies that ask for it (USD, CAD, AUD, AED) */
  address?: BodyAddress;
  bank?: { address?: string; country?: string };
  intermediaryBank?: {
    swiftBic: string;
    name?: string;
    address?: string;
    country?: string;
  };
  ultimateCreditor?: BodyParty;
  ultimateDebtor?: BodyParty;
} & Partial<Record<RequestAccountKey, string>>;

export type NgnBank = { code: string; name: string };

/** One row of GET /beneficiaries (and GET /beneficiaries/:id). */
export type SavedBeneficiary = {
  id: string;
  alias: string | null;
  type: "INDIVIDUAL" | "COMPANY";
  status: string | null;
  createdAt?: string;
  updatedAt?: string;
  isFavorite: boolean;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  accountHolderAddress: string | null;
  accountIban: string | null;
  accountNumber: string | null;
  bankName: string | null;
  countryCode: string | null;
  mobileOperator: string | null;
  routingNumber: string | null;
  sortCode: string | null;
  swiftBic: string | null;
  walletId: string | null;
  /** the currency's code, e.g. "EUR" (the v2 list sends this) */
  currency?: string | null;
  /** older responses: the currency as a relation */
  Currency?: { symbol: string; name: string } | null;
  /** anything else the API sends (bankCode, bsb, a structured address…) */
  [extra: string]: unknown;
};

export type BeneficiaryPage = {
  items: SavedBeneficiary[];
  total: number;
  page: number;
  limit: number;
};

export type BeneficiaryQuery = {
  /** only this currency's beneficiaries; all of them when left out */
  currency?: string | null;
  /** alias, names, account number… */
  search?: string;
  type?: "INDIVIDUAL" | "COMPANY" | null;
  /** favourites first */
  isFavourite?: boolean;
  page?: number;
  /** at most 100 */
  limit?: number;
  /** by date added */
  sort?: "asc" | "desc";
};

export type BankCheckState = BankCheck & {
  scheme: BankScheme | null;
  /** starts a check that's waiting for typing to stop */
  checkNow?: () => void;
};

export type BeneficiaryCurrency = {
  code: string;
  name: string;
  symbol: string;
  countryCode: string | null;
};
