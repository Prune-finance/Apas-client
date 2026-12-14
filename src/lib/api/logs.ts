import type { AxiosRequestConfig } from "axios";
import { authApi, PathPart } from "./clients";

/** GET /admin/logs/all?${params} */
export const fetchLogList = (params: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/logs/all?${params}`, config);
