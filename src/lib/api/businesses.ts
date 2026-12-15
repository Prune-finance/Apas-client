import type { AxiosRequestConfig } from "axios";
import { PathPart, accountsApi, authApi, questionnaireApi } from "./clients";

/** GET /business/businesses?${part0} */
export const fetchOnboardedBusinesses = (
  part0: PathPart,
  config?: AxiosRequestConfig,
) => questionnaireApi.get(`/business/businesses?${part0}`, config);

/** GET /admin/business-stats?${params} */
export const fetchBusinessStats = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/business-stats?${params}`, config);

/** GET /admin/businesses/${id} */
export const fetchAdminBusiness = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/businesses/${id}`, config);

/** GET /business/businesses/${id} */
export const fetchOnboardedBusiness = (
  id: PathPart,
  config?: AxiosRequestConfig,
) => questionnaireApi.get(`/business/businesses/${id}`, config);

/** GET /admin/services/business/${id} */
export const fetchBusinessServices = (
  id: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/services/business/${id}`, config);

/** GET /auth/company/services */
export const fetchCompanyServices = (config?: AxiosRequestConfig) =>
  authApi.get("/auth/company/services", config);

/** GET /auth/company?${part0} */
export const fetchCompanies = (part0: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/auth/company?${part0}`, config);

// Admin dashboard

/** GET /admin/company/:companyId/accounts?:params */
export const fetchAdminCompanyAccounts = (
  companyId: PathPart,
  params: PathPart,
  config?: AxiosRequestConfig,
) => accountsApi.get(`/admin/company/${companyId}/accounts?${params}`, config);

/** GET /admin/company/:companyId/secrets */
export const fetchCompanySecrets = (
  companyId: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/company/${companyId}/secrets`, config);

/** PATCH /admin/company/:companyId */
export const updateCompany = (
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/company/${companyId}`, body, config);

/** POST /admin/business/:companyId/account-issuance/enable */
export const enableAccountIssuance = (
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/business/${companyId}/account-issuance/enable`, body, config);

/** POST /admin/company/kyc/:companyId */
export const setCompanyTrustKyc = (
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/company/kyc/${companyId}`, body, config);

/** POST /admin/company/:companyId/toggle-status */
export const toggleCompanyStatus = (
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/company/${companyId}/toggle-status`, body, config);

/** POST /admin/company/:companyId/users/add */
export const addCompanyUser = (
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/company/${companyId}/users/add`, body, config);

/** POST /admin/registration-link */
export const sendRegistrationLink = (
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post("/admin/registration-link", body, config);

/** POST /admin/service/:serviceId/company/:companyId/toggle */
export const toggleCompanyService = (
  serviceId: PathPart,
  companyId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/service/${serviceId}/company/${companyId}/toggle`, body, config);
