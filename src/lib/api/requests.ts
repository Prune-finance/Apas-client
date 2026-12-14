import type { AxiosRequestConfig } from "axios";
import { accountsApi, authApi, payoutsApi, PathPart } from "./clients";

/** GET /admin/${path} */
export const fetchAdminRequestList = (
  path: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/${path}`, config);

/** GET /admin/requests/all */
export const fetchAdminRequests = (config?: AxiosRequestConfig) =>
  accountsApi.get("/admin/requests/all", config);

/** GET /currency-accounts/requests/admin-get-business-currency-account-requests?type=${location} */
export const fetchAdminCurrencyAccountRequests = (
  location: PathPart,
  config?: AxiosRequestConfig,
) =>
  accountsApi.get(
    `/currency-accounts/requests/admin-get-business-currency-account-requests?type=${location}`,
    config,
  );

/** GET /currency-accounts/requests/get-business-currency-account-requests */
export const fetchCurrencyAccountRequests = (config?: AxiosRequestConfig) =>
  accountsApi.get(
    "/currency-accounts/requests/get-business-currency-account-requests",
    config,
  );

/** GET /admin/business/${businessId}/requests/all */
export const fetchBusinessRequests = (
  businessId: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/business/${businessId}/requests/all`, config);

/** GET /admin/transaction/requests */
export const fetchAdminTransactionRequests = (config?: AxiosRequestConfig) =>
  payoutsApi.get("/admin/transaction/requests", config);

/** GET /admin/requests/${id} */
export const fetchAdminRequest = (id: PathPart, config?: AxiosRequestConfig) =>
  accountsApi.get(`/admin/requests/${id}`, config);

/** GET /requests/${id} */
export const fetchRequestById = (id: PathPart, config?: AxiosRequestConfig) =>
  accountsApi.get(`/requests/${id}`, config);

/** GET /admin/debit/requests */
export const fetchAdminDebitRequests = (config?: AxiosRequestConfig) =>
  payoutsApi.get("/admin/debit/requests", config);

/** GET /admin/requests/payout */
export const fetchAdminPayoutRequests = (config?: AxiosRequestConfig) =>
  accountsApi.get("/admin/requests/payout", config);

/** GET /admin/businesses/account-requests */
export const fetchBusinessesWithAccountRequests = (
  config?: AxiosRequestConfig,
) => authApi.get("/admin/businesses/account-requests", config);

/** GET /admin/businesses/debit-requests */
export const fetchBusinessesWithDebitRequests = (config?: AxiosRequestConfig) =>
  authApi.get("/admin/businesses/debit-requests", config);

/** GET /admin/debit/${id}/requests */
export const fetchBusinessDebitRequests = (
  id: PathPart,
  config?: AxiosRequestConfig,
) => payoutsApi.get(`/admin/debit/${id}/requests`, config);

/** GET /admin/keys/requests */
export const fetchKeyRequests = (config?: AxiosRequestConfig) =>
  authApi.get("/admin/keys/requests", config);

/** GET /admin/keys/requests/${id} */
export const fetchKeyRequest = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/keys/requests/${id}`, config);

/** GET /admin/business/${id}/requests${path} */
export const fetchBusinessRequestsByType = (
  id: PathPart,
  path: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/business/${id}/requests${path}`, config);

/** GET /payout/transaction/requests */
export const fetchPayoutTransactionRequests = (config?: AxiosRequestConfig) =>
  payoutsApi.request({ url: "/payout/transaction/requests", ...config });

/** GET /accounts/dashboard/requests */
export const fetchAccountRequests = (config?: AxiosRequestConfig) =>
  accountsApi.request({ url: "/accounts/dashboard/requests", ...config });

/** GET /payout/debit/requests */
export const fetchDebitRequests = (config?: AxiosRequestConfig) =>
  payoutsApi.request({ url: "/payout/debit/requests", ...config });
