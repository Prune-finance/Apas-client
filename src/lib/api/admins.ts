import type { AxiosRequestConfig } from "axios";
import { authApi, PathPart } from "./clients";

/** GET /admin/admins?${params} */
export const fetchAdmins = (params: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/admins?${params}`, config);

/** GET /admin/admins/${id} */
export const fetchAdmin = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/admins/${id}`, config);

/** GET /admin/businesses/${id}/users?${params} */
export const fetchBusinessUsers = (
  id: PathPart,
  params: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/businesses/${id}/users?${params}`, config);

/** GET /admin/businesses/${businessId}/users/${userId} */
export const fetchBusinessUser = (
  businessId: PathPart,
  userId: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/businesses/${businessId}/users/${userId}`, config);

/** GET /auth/users */
export const fetchTeamUsers = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/auth/users", ...config });
