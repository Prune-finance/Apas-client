import type { AxiosRequestConfig } from "axios";
import { PathPart, accountsApi, sendMoneyApi } from "./clients";

/** GET /admin/accounts?${params} */
export const fetchAdminAccounts = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts?${params}`, config);

/** GET /admin/accounts/${id} */
export const fetchAdminAccount = (id: PathPart, config?: AxiosRequestConfig) =>
  accountsApi.get(`/admin/accounts/${id}`, config);

/** GET /admin/company/${id}/default-account${query} */
export const fetchAdminCompanyDefaultAccount = (
  id: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/company/${id}/default-account${query}`, config);

/** GET /admin/company/${id}/payout-account${query} */
export const fetchAdminCompanyPayoutAccount = (
  id: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/company/${id}/payout-account${query}`, config);

/** GET /admin/accounts/payout?${params} */
export const fetchAdminPayoutAccounts = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts/payout?${params}`, config);

/** GET /accounts/validate/dashboard */
export const fetchValidateDashboard = (config?: AxiosRequestConfig) =>
  accountsApi.get("/accounts/validate/dashboard", config);

/** POST /accounts/validate/dashboard */
export const validateBankDetails = (
  body?: unknown,
  config?: AxiosRequestConfig,
) => accountsApi.post("/accounts/validate/dashboard", body, config);

/** GET /accounts/${id}/dashboard?currency=${currency} */
export const fetchAccountDashboard = (
  id: PathPart,
  currency: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/accounts/${id}/dashboard?currency=${currency}`, config);

/** GET /admin/accounts/number/${iban} */
export const fetchAdminAccountByNumber = (
  iban: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/accounts/number/${iban}`, config);

/** GET /accounts/number/${iban} */
export const fetchAccountByNumber = (
  iban: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/accounts/number/${iban}`, config);

/** GET /accounts/default */
export const fetchDefaultAccountDetails = (config?: AxiosRequestConfig) =>
  accountsApi.get("/accounts/default", config);

/** GET /currency-accounts/${id}?currency=${currency} */
export const fetchCurrencyAccount = (
  id: PathPart,
  currency: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/currency-accounts/${id}?currency=${currency}`, config);

/** GET /currency-accounts/admin-get-account-by-id/${id}${query} */
export const fetchAdminCurrencyAccount = (
  id: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/currency-accounts/admin-get-account-by-id/${id}${query}`,
    config,
  );

/** GET /currency-accounts/list?type=COMPANY_ACCOUNT */
export const fetchCompanyCurrencyAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("/currency-accounts/list?type=COMPANY_ACCOUNT", config);

/** GET v2 /accounts/beneficiaries?${params}&currency=${currency} */
export const fetchBeneficiaryAccounts = (
  params: PathPart,
  currency: PathPart,
  config?: AxiosRequestConfig,
) =>
  sendMoneyApi.get(
    `/accounts/beneficiaries?${params}&currency=${currency}`,
    config,
  );

/** GET v2 /accounts/beneficiaries?search=${search}&currency=${currency}&type=${type} */
export const searchBeneficiaryAccounts = (
  search: PathPart,
  currency: PathPart,
  type: PathPart,
  config?: AxiosRequestConfig,
) =>
  sendMoneyApi.get(
    `/accounts/beneficiaries?search=${search}&currency=${currency}&type=${type}`,
    config,
  );

/** GET /currency-accounts/requests/get-business-currency-account-request-status */
export const fetchCurrencyAccountRequestStatus = (
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    "/currency-accounts/requests/get-business-currency-account-request-status",
    config,
  );

/** GET /currency-accounts/list/${id}?${query} */
export const fetchCurrencyAccountList = (
  id: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/currency-accounts/list/${id}?${query}`, config);

/** GET /currency-accounts/get-account-by-currency/${currency} */
export const fetchCurrencyAccountByCurrency = (
  currency: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/currency-accounts/get-account-by-currency/${currency}`,
    config,
  );

/** GET /currency-accounts/requests/get-business-currency-account-status */
export const fetchCurrencyAccountStatus = (config?: AxiosRequestConfig) =>
  accountsApi.get(
    "/currency-accounts/requests/get-business-currency-account-status",
    config,
  );

/** GET /accounts/banks */
export const fetchBanks = (config?: AxiosRequestConfig) =>
  accountsApi.get("/accounts/banks", config);

/** GET /accounts/payout */
export const fetchPayoutAccount = (config?: AxiosRequestConfig) =>
  accountsApi.get("/accounts/payout", config);

/** GET /currency-accounts/list?type=PAYOUT_ACCOUNT */
export const fetchPayoutCurrencyAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("/currency-accounts/list?type=PAYOUT_ACCOUNT", config);

/** GET admin/accounts/default/export */
export const exportAdminDefaultAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("admin/accounts/default/export", config);

/** GET admin/accounts/all/export */
export const exportAdminAllAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("admin/accounts/all/export", config);

/** GET admin/accounts/export */
export const exportAdminIssuedAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("admin/accounts/export", config);

/** GET admin/accounts/payout/export */
export const exportAdminPayoutAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.get("admin/accounts/payout/export", config);

/** GET /admin/accounts/statistics */
export const fetchAccountStatistics = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "/admin/accounts/statistics", ...config });

/** GET /accounts/dashboard */
export const fetchUserAccounts = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "/accounts/dashboard", ...config });

/** GET /accounts/dashboard/requests/all */
export const fetchAccountIssuanceRequests = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "/accounts/dashboard/requests/all", ...config });

type Id = string | number | undefined;

/** PATCH /accounts/:id/<freeze | unfreeze | activate | deactivate> */
export const updateAccountStatus = (id: Id, action: string, body: unknown) =>
  accountsApi.patch(`/accounts/${id}/${action}`, body);

/** GET /accounts/account-issuance: asks for accounts to be issued. */
export const requestAccountIssuance = () =>
  accountsApi.get(`/accounts/account-issuance`);

/** POST /currency-accounts/requests/request-business-currency-account */
export const requestCurrencyAccount = (body: unknown) =>
  accountsApi.post(
    `/currency-accounts/requests/request-business-currency-account`,
    body,
  );
