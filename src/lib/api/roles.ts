import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi } from "./clients";

/** GET roles */
export const fetchRoles = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "roles", ...config });

/** GET roles/${id} */
export const fetchRole = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.request({ url: `roles/${id}`, ...config });

/** GET roles/deactivated */
export const fetchDeactivatedRoles = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "roles/deactivated", ...config });

/** GET roles/permissions */
export const fetchPermissionsByCategory = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "roles/permissions", ...config });

// Team roles (auth service). Used with useAxios({ request, method, body }).

/** POST /roles: creates a role. */
export const createRole = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "roles", ...config });

/** PATCH /roles/:id */
export const updateRole = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.request({ url: `roles/${id}`, ...config });

/** PATCH /roles/:id/deactivate */
export const deactivateRole = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.request({ url: `/roles/${id}/deactivate`, ...config });
