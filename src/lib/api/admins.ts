import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi } from "./clients";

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

// Admin dashboard

/** PATCH /admin/admin/:id */
export const updateAdmin = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/admin/${id}`, body, config);

/** PATCH /admin/businesses/:businessId/users/:userId/update */
export const updateBusinessUser = (
  businessId: PathPart,
  userId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/businesses/${businessId}/users/${userId}/update`, body, config);

/** PATCH /admin/businesses/:businessId/users/:userId/:action */
export const updateBusinessUserStatus = (
  businessId: PathPart,
  userId: PathPart,
  action: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/businesses/${businessId}/users/${userId}/${action}`, body, config);

/** POST /admin/businesses/:businessId/users/:userId/request-password-reset */
export const resetBusinessUserPassword = (
  businessId: PathPart,
  userId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/businesses/${businessId}/users/${userId}/request-password-reset`, body, config);

/** POST /admin/new-admin */
export const createAdmin = (body?: unknown, config?: AxiosRequestConfig) =>
  authApi.post("/admin/new-admin", body, config);
