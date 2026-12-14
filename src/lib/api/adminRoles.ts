import type { AxiosRequestConfig } from "axios";
import { authApi, PathPart } from "./clients";

/** GET /admin/me */
export const fetchAdminMe = (config?: AxiosRequestConfig) =>
  authApi.get("/admin/me", config);

/** POST /admin/roles */
export const createAdminRole = (body?: unknown, config?: AxiosRequestConfig) =>
  authApi.post("/admin/roles", body, config);

/** PATCH /admin/roles/${id} */
export const updateAdminRole = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/roles/${id}`, body, config);

/** PATCH /admin/roles/${id}/activate */
export const activateAdminRole = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/roles/${id}/activate`, body, config);

/** PATCH /admin/roles/${id}/deactivate */
export const deactivateAdminRole = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/roles/${id}/deactivate`, body, config);

/** PATCH /admin/roles/admins/${adminId} */
export const setAdminRoles = (
  adminId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/roles/admins/${adminId}`, body, config);

/** PATCH /admin/roles/admins/${adminId}/privileges */
export const setAdminPrivileges = <T = any>(
  adminId: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) =>
  authApi.patch<T>(`/admin/roles/admins/${adminId}/privileges`, body, config);

/** GET /admin/roles */
export const fetchAdminRoles = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/admin/roles", ...config });

/** GET /admin/roles/${id} */
export const fetchAdminRole = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.request({ url: `/admin/roles/${id}`, ...config });

/** GET /admin/roles/admins/${adminId} */
export const fetchAdminAccess = (
  adminId: PathPart,
  config?: AxiosRequestConfig,
) => authApi.request({ url: `/admin/roles/admins/${adminId}`, ...config });

/** GET /admin/permissions */
export const fetchAdminPermissions = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/admin/permissions", ...config });
