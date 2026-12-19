import { dashboardApi } from "./clients";
import type {
  BreakdownData,
  BreakdownPeriod,
  DashboardTransaction,
  Envelope,
  RatesData,
  TransactionCountData,
  TransactionsQuery,
  VolumeData,
  VolumePeriod,
} from "@/lib/data/dashboard/types";

/** GET a dashboard endpoint and unwrap its { status, message, data } envelope. */
async function getData<T>(path: string, params?: object) {
  const { data } = await dashboardApi.get<Envelope<T>>(`/dashboard${path}`, { params });
  if (data?.status === false) throw new Error(data.message);
  return data.data;
}

/** Today's Rates: every pair, or only pairs with `currency` on either side. */
export const fetchDashboardRates = (currency?: string) =>
  getData<RatesData>("/rates", currency ? { currency } : undefined);

/** The latest transactions across every currency, newest first. */
export const fetchDashboardTransactions = (query: TransactionsQuery = {}) =>
  getData<DashboardTransaction[]>("/transactions", query);

/** One bar per period, every amount converted into `currency`. */
export const fetchTransactionVolume = (currency: string, period: VolumePeriod) =>
  getData<VolumeData>("/transaction-volume", { currency, period });

/** Each currency's volume in its own money, with a share for the bar width. */
export const fetchVolumeBreakdown = (period: BreakdownPeriod, currency?: string) =>
  getData<BreakdownData>(
    "/transaction-volume/breakdown",
    currency ? { period, currency } : { period },
  );

/** How many transactions each currency had in the period, with its share of them. */
export const fetchTransactionCounts = (period: BreakdownPeriod) =>
  getData<TransactionCountData>("/transaction-counts", { period });
