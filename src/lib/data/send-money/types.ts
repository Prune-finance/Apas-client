// Send Money: the API's shapes (currencies, rates, documents, transfers).
export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  countryCode: string;
}

/** One possible pair for the currency asked about (GET /send-money/currency-options). */
export interface CurrencyOption {
  /** the other side of the pair: the "to" currency when asking with from, and vice versa */
  currency: CurrencyInfo;
  from: string;
  to: string;
  rate: string;
  /** how the rate turns the sent amount into the received one */
  operation: "DIVIDE" | "MULTIPLY";
  displayRate: string;
  rateUpdatedAt: string;
  fee: { flat: string; percent: string; currency: string };
  minSendAmount: string | null;
  maxSendAmount: string | null;
}

/** A rate for one direction (GET /send-money/rates): the option without its currency info. */
export type RateDirection = Omit<CurrencyOption, "currency">;

/** Which currency the user picked last: that side is sent as the query param. */
export type CurrencyAnchor = { side: "from" | "to"; code: string };

/** A currency a picker can list. */
export type PillCurrency = {
  code: string;
  name?: string;
  symbol?: string;
  countryCode?: string;
};

/** What one /send-money/currency-options call gave each picker. */
export type CurrencyLists = {
  send: PillCurrency[];
  receive: PillCurrency[];
  /** the pairs (with rate and fees) when asked with ?from= or ?to= */
  options: CurrencyOption[];
};

export type CurrencyListState = CurrencyLists & {
  loading: boolean;
  error: string | null;
};

export type Quote = {
  receiveAmount: number;
  rate: number;
  fee: number;
  feeCurrency: string;
  totalDebit: number;
  displayRate: string;
  min: number | null;
  max: number | null;
};

/** A file stored by POST /send-money/documents; its id goes with the transfer. */
export interface UploadedDocument {
  id: string;
  purpose: string;
  kind: string | null;
  number: string | null;
  fileName: string;
  mimeType: string;
  size: number;
  transferId: string | null;
  uploadedAt: string;
}

export type DocumentPurpose = "SUPPORTING" | "PROOF_OF_PAYMENT";

type Address = {
  line1: string;
  line2?: string | null;
  city: string;
  postalCode: string;
  country: string;
};

export interface TransferBeneficiary {
  savedBeneficiaryId: string | null;
  save: boolean;
  type: "COMPANY" | "INDIVIDUAL";
  accountName: string;
  accountNumber: string | null;
  iban: string | null;
  sortCode: string | null;
  routingNumber: string | null;
  swiftBic: string | null;
  bankName: string | null;
  bankAddress: string | null;
  bankCountry: string | null;
  address: Address | null;
}

/** POST /send-money/transfers body. */
export interface TransferRequest {
  sourceCurrency: string;
  targetCurrency: string;
  /** "1500000.00": the sent amount when fixedSide is SEND, the received one for RECEIVE */
  amount: string;
  fixedSide: "SEND" | "RECEIVE";
  beneficiary: TransferBeneficiary;
  narration: string | null;
  intermediaryBank: {
    bankName: string;
    bic: string;
    accountNumber: string;
    country: string;
  } | null;
  ultimateDebtor: { name: string; address: Address | null } | null;
  sender: {
    name: string;
    tradingName: string | null;
    address: string | null;
    country: string | null;
    email: string | null;
    phone: string | null;
  };
  documents: { id: string; kind: string; number: string }[];
}

export interface TimelineEntry {
  key: string;
  label: string;
  status: string;
  at: string | null;
}

/** The transfer as the API returns it (a DRAFT right after saving). */
export interface Transfer extends Omit<TransferRequest, "documents"> {
  id: string;
  reference: string;
  status: string;
  documents: {
    id: string;
    purpose: string;
    kind: string | null;
    number: string | null;
    fileName: string;
    mimeType: string;
    size: number;
    transferId: string | null;
    uploadedAt: string;
  }[];
  proofOfPayment: unknown[];
  figures: unknown;
  collectionBank: unknown;
  virtualAccount: unknown;
  timeline: TimelineEntry[];
  paymentConfirmedAt: string | null;
  cancelledAt: string | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * A bank the sender pays into (GET /send-money/collection-banks). No sample
 * response was shared, so the common field names are all accepted.
 */
export interface CollectionBank {
  id: string;
  name: string;
  logo: string | null;
  feePercent: number | null;
}

/**
 * The business sending the money (GET /send-money/sender-profile). No sample
 * response yet: read with the same names as `sender` in the transfer body,
 * and the address may be one line or split into parts.
 */
export interface SenderProfile {
  name: string;
  tradingName: string | null;
  email: string | null;
  phone: string | null;
  country: string | null;
  /** one line, as the transfer body sends it */
  address: string | null;
  /** the parts, for the form's address fields */
  addressParts: {
    line1: string;
    line2: string;
    city: string;
    postalCode: string;
    country: string;
  };
}
