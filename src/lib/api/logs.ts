import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi } from "./clients";

/** GET /admin/logs/all?${params} */
export const fetchLogList = (params: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/logs/all?${params}`, config);

// Admin dashboard

/** GET /admin/logs/all?limit=:limit */
export const fetchLogsUpTo = (limit: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/logs/all?limit=${limit}`, config);
