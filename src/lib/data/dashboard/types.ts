// Responses of the dashboard home endpoints (GET /v2/dashboard/*), as the
// backend's frontend guide gives them. Numbers come as strings: amounts with
// 2 decimals ("10000.00"), rates with 8 ("1900.00000000").

export type Money = string;
export type Rate = string;

export interface DashboardCurrency {
  code: string;
  name: string;
  symbol: string;
  /** ISO 3166 alpha-2 for the flag (EU for the euro); can be null */
  countryCode: string | null;
}

export interface Envelope<T, M = undefined> {
  status: boolean;
  message: string;
  data: T;
  meta?: M;
  code: number;
}

// GET /dashboard/rates
export type RateSource = "PAIR" | "PROVIDER" | "UNAVAILABLE";
export type Trend = "UP" | "DOWN" | "FLAT";

export interface RateSide {
  rate: Rate | null;
  displayRate: string | null;
  source: RateSource;
  pairId: string | null;
  changePercent: string | null;
  trend: Trend | null;
  updatedAt: string | null;
}

export interface RatePair {
  pair: string;
  base: DashboardCurrency;
  quote: DashboardCurrency;
  buy: RateSide;
  sell: RateSide;
}

export interface RatesData {
  asOf: string;
  refreshIntervalSeconds: number;
  provider: {
    name: string;
    available: boolean;
    fetchedAt: string | null;
    message: string | null;
  } | null;
  rates: RatePair[];
}

// GET /dashboard/transactions
export interface Party {
  name: string | null;
  account: string | null;
}

export type DashboardTransactionStatus =
  | "SUCCESSFUL"
  | "PENDING"
  | "FAILED"
  | "CANCELLED"
  | "REVERSED";

export interface DashboardTransaction {
  id: string;
  source: "ACCOUNT" | "SEND_MONEY";
  currency: string;
  type: "DEBIT" | "CREDIT";
  amount: Money;
  status: DashboardTransactionStatus;
  rawStatus: string;
  reference: string | null;
  narration: string | null;
  createdAt: string;
  beneficiary: Party;
  sender: Party;
  /** the other side: the beneficiary on a debit, the sender on a credit */
  counterparty: Party;
}

export interface TransactionsQuery {
  /** 1 to 50; the API's default is 7 */
  limit?: number;
  currency?: string;
  type?: "DEBIT" | "CREDIT";
}

// Shared by both volume endpoints
export interface Conversion {
  rates: {
    from: string;
    to: string;
    rate: Rate;
    source: "PROVIDER" | "PAIR" | "PAIR_INVERSE";
  }[];
  /** currencies with no rate right now: left out of the totals */
  unconverted: { currency: string; amount: Money; count: number }[];
}

// GET /dashboard/transaction-volume
export type VolumePeriod = "7D" | "30D" | "3M" | "6M" | "12M";

export interface VolumeData {
  currency: string;
  period: VolumePeriod;
  granularity: "DAY" | "MONTH";
  from: string;
  to: string;
  total: Money;
  count: number;
  /** one per bar, in order, empty periods included */
  buckets: { start: string; end: string; amount: Money; count: number }[];
  conversion: Conversion;
}

// GET /dashboard/transaction-volume/breakdown
export type BreakdownPeriod = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface BreakdownItem {
  currency: DashboardCurrency;
  /** in the currency's own money */
  amount: Money;
  count: number;
  converted: { amount: Money; rate: Rate | null; source: string | null } | null;
  /** 0 to 100; null when there is no rate for this currency right now */
  sharePercent: string | null;
}

export interface BreakdownData {
  currency: string;
  period: BreakdownPeriod;
  from: string;
  to: string;
  total: Money;
  count: number;
  /** biggest first */
  items: BreakdownItem[];
  conversion: Conversion;
}

// GET /dashboard/transaction-counts?period=DAILY (DAILY if left out)
export interface TransactionCountItem {
  currency: DashboardCurrency;
  count: number;
  /** 0 to 100, e.g. "71.58" */
  sharePercent: string;
}

export interface TransactionCountData {
  period: BreakdownPeriod;
  from: string;
  to: string;
  total: number;
  /** biggest first */
  items: TransactionCountItem[];
}
