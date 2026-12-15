import type { AxiosRequestConfig } from "axios";
import { PathPart, ratesApi } from "./clients";

/** GET /currencies */
export const fetchRateCurrencies = (config?: AxiosRequestConfig) =>
  ratesApi.get("/currencies", config);

/** GET /meta */
export const fetchRatesMeta = (config?: AxiosRequestConfig) =>
  ratesApi.get("/meta", config);

/** GET /pairs */
export const fetchRatePairs = (config?: AxiosRequestConfig) =>
  ratesApi.get("/pairs", config);

/** GET /audit-logs */
export const fetchRateAuditLogs = (config?: AxiosRequestConfig) =>
  ratesApi.get("/audit-logs", config);

/** GET /pairs/${id} */
export const fetchRatePair = (id: PathPart, config?: AxiosRequestConfig) =>
  ratesApi.get(`/pairs/${id}`, config);

/** GET /changes */
export const fetchRateChanges = (config?: AxiosRequestConfig) =>
  ratesApi.get("/changes", config);

/** GET /pairs/${pairId}/chart */
export const fetchRatePairChart = (
  pairId: PathPart,
  config?: AxiosRequestConfig,
) => ratesApi.get(`/pairs/${pairId}/chart`, config);

// Admin dashboard

/** GET /audit-logs/export */
export const exportRateAuditLogs = (config?: AxiosRequestConfig) =>
  ratesApi.get("/audit-logs/export", config);

/** GET /pairs/export */
export const exportRatePairs = (config?: AxiosRequestConfig) =>
  ratesApi.get("/pairs/export", config);

/** PATCH /pairs/:id/status */
export const updateRatePairStatus = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => ratesApi.patch(`/pairs/${id}/status`, body, config);
