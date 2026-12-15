import type { AxiosRequestConfig } from "axios";
import { PathPart, accountsApi, payoutsApi } from "./clients";

/** GET /admin/accounts/${path} */
export const fetchAdminAccountTransactions = (
  path: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts/${path}`, config);

/** GET /accounts/transactions/${id}/data */
export const fetchTransactionData = (
  id: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/accounts/transactions/${id}/data`, config);

/** GET /admin/accounts/businesses/transactions/${trxId}/data */
export const fetchAdminTransactionData = (
  trxId: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/admin/accounts/businesses/transactions/${trxId}/data`,
    config,
  );

/** GET /admin/accounts/business/${id}/transactions */
export const fetchBusinessTransactions = (
  id: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts/business/${id}/transactions`, config);

/** GET /currency-account-transactions/${id}/${currencyCode} */
export const fetchCurrencyAccountTransactions = (
  id: PathPart,
  currencyCode: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/currency-account-transactions/${id}/${currencyCode}`,
    config,
  );

/** GET /admin/accounts/business/company-account/${id}/transactions */
export const fetchCompanyAccountTransactions = (
  id: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/admin/accounts/business/company-account/${id}/transactions`,
    config,
  );

/** GET /admin/accounts/business/payout-account/${id}/transactions */
export const fetchPayoutAccountTransactions = (
  id: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/admin/accounts/business/payout-account/${id}/transactions`,
    config,
  );

/** GET /admin/accounts/businesses/transactions */
export const fetchOwnerAccountTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.get("/admin/accounts/businesses/transactions", config);

/** GET /admin/accounts/transactions/gbp */
export const fetchGbpTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.get("/admin/accounts/transactions/gbp", config);

/** GET /admin/accounts/transactions/usd */
export const fetchUsdTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.get("/admin/accounts/transactions/usd", config);

/** GET /admin/transactions */
export const fetchAdminPayoutTransactions = (config?: AxiosRequestConfig) =>
  payoutsApi.get("/admin/transactions", config);

/** GET /admin/accounts/number/${iban}/transactions */
export const fetchAdminTransactionsByAccountNumber = (
  iban: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts/number/${iban}/transactions`, config);

/** GET /accounts/number/${iban}/transactions */
export const fetchTransactionsByAccountNumber = (
  iban: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/accounts/number/${iban}/transactions`, config);

/** GET admin/accounts/businesses/transactions/export */
export const exportOwnerAccountTransactionsFile = (
  config?: AxiosRequestConfig,
) => accountsApi.get("admin/accounts/businesses/transactions/export", config);

/** GET admin/accounts/transactions/export */
export const exportIssuedAccountTransactionsFile = (
  config?: AxiosRequestConfig,
) => accountsApi.get("admin/accounts/transactions/export", config);

/** GET admin/transactions/export */
export const exportPayoutTransactionsFile = (config?: AxiosRequestConfig) =>
  payoutsApi.get("admin/transactions/export", config);

/** GET admin/accounts/transactions/all/export */
export const exportAllAccountTransactionsFile = (config?: AxiosRequestConfig) =>
  accountsApi.get("admin/accounts/transactions/all/export", config);

/** GET accounts/company/transactions/export */
export const exportUserBusinessTransactionsFile = (
  config?: AxiosRequestConfig,
) => accountsApi.get("accounts/company/transactions/export", config);

/** GET accounts/transactions/export */
export const exportUserIssuedAccountTransactionsFile = (
  config?: AxiosRequestConfig,
) => accountsApi.get("accounts/transactions/export", config);

/** GET payout/transactions/export */
export const exportUserPayoutTransactionsFile = (config?: AxiosRequestConfig) =>
  payoutsApi.get("payout/transactions/export", config);

/** GET accounts/company/transactions/all/export */
export const exportUserAllTransactionsFile = (config?: AxiosRequestConfig) =>
  accountsApi.get("accounts/company/transactions/all/export", config);

/** GET accounts/${accountID}/export */
export const exportAccountTransactionsFile = (
  accountID: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`accounts/${accountID}/export`, config);

/** GET admin/accounts/business/company-account/${accountID}/transactions/export */
export const exportCompanyAccountTransactionsFile = (
  accountID: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `admin/accounts/business/company-account/${accountID}/transactions/export`,
    config,
  );

/** GET admin/accounts/business/payout-account/${accountID}/transactions/export */
export const exportPayoutAccountTransactionsFile = (
  accountID: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `admin/accounts/business/payout-account/${accountID}/transactions/export`,
    config,
  );

/** GET admin/accounts/issued/${accountID}/transactions/export */
export const exportIssuedAccountTransactionsByIdFile = (
  accountID: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `admin/accounts/issued/${accountID}/transactions/export`,
    config,
  );

/** GET /accounts/${path} */
export const fetchUserTransactions = (
  path: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.request({ url: `/accounts/${path}`, ...config });

/** GET /accounts/company/transactions */
export const fetchUserDefaultTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "/accounts/company/transactions", ...config });

/** GET currency-accounts/transactions/get-company-currency-account-transactions/${currency} */
export const fetchUserCurrencyTransactions = (
  currency: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.request({
    url: `currency-accounts/transactions/get-company-currency-account-transactions/${currency}`,
    ...config,
  });

/** GET admin/accounts/businesses/transactions */
export const fetchOwnerAccountTransactionsList = (
  config?: AxiosRequestConfig,
) =>
  accountsApi.request({
    url: "admin/accounts/businesses/transactions",
    ...config,
  });

/** GET admin/accounts/transactions */
export const fetchIssuedAccountTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "admin/accounts/transactions", ...config });

/** GET admin/transactions */
export const fetchPayoutCurrencyTransactions = (config?: AxiosRequestConfig) =>
  payoutsApi.request({ url: "admin/transactions", ...config });

/** GET admin/accounts/transactions/all */
export const fetchAllAccountTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "admin/accounts/transactions/all", ...config });

/** GET accounts/company/transactions */
export const fetchUserBusinessTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "accounts/company/transactions", ...config });

/** GET accounts/transactions */
export const fetchUserIssuedAccountTransactions = (
  config?: AxiosRequestConfig,
) => accountsApi.request({ url: "accounts/transactions", ...config });

/** GET accounts/company/transactions/all */
export const fetchUserAllTransactions = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "accounts/company/transactions/all", ...config });

/** GET currency-accounts/admin-get-account-transactions-by-id/${id}/${symbol} */
export const fetchAdminCurrencyTransactions = (
  id: PathPart,
  symbol: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.request({
    url: `currency-accounts/admin-get-account-transactions-by-id/${id}/${symbol}`,
    ...config,
  });

/** GET /payout/transactions */
export const fetchUserPayoutTransactions = (config?: AxiosRequestConfig) =>
  payoutsApi.request({ url: "/payout/transactions", ...config });

/** The company's transactions list (the shared hooks in lib/hooks/transactions read it too). */
export const LIST_ENDPOINT = "accounts/company/transactions/all";

/** GET the list with limit=1: its meta.total is how many transactions match. */
export const fetchTransactionTotal = (
  params: Record<string, string | number>,
) =>
  accountsApi
    .get<{ meta?: { total?: number } }>(LIST_ENDPOINT, { params })
    .then(({ data }) => data?.meta?.total ?? 0);
