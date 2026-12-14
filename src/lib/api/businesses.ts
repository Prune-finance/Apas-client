import type { AxiosRequestConfig } from "axios";
import { authApi, questionnaireApi, PathPart } from "./clients";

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
