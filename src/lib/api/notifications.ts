import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi } from "./clients";

/** GET /admin/notifications?${params}${query} */
export const fetchAdminNotifications = (
  params: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/notifications?${params}${query}`, config);

/** GET /notifications?${params}${query} */
export const fetchUserNotifications = (
  params: PathPart,
  query: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/notifications?${params}${query}`, config);

/** PATCH /notifications/mark-all-as-read */
export const markAllNotificationsRead = () =>
  authApi.patch(`/notifications/mark-all-as-read`, {});

// Admin dashboard

/** PATCH /admin/notifications/mark-all-as-read */
export const markAllAdminNotificationsRead = (
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch("/admin/notifications/mark-all-as-read", body, config);
