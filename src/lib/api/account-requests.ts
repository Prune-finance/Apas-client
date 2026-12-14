import type { AxiosRequestConfig } from "axios";
import { PathPart, accountsApi } from "./clients";

type Id = string | number | undefined;

/** POST /accounts/dashboard/requests/:id/document/upload */
export const uploadRequestDocuments = (id: Id, body: unknown) =>
  accountsApi.post(`/accounts/dashboard/requests/${id}/document/upload`, body);

/** PATCH /accounts/requests/:id/cancel */
export const cancelAccountRequest = (id: Id) =>
  accountsApi.patch(`/accounts/requests/${id}/cancel`, {});

// Admin dashboard

/** POST /admin/request/approve/:id */
export const approveAccountRequest = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => accountsApi.post(`/admin/request/approve/${id}`, body, config);

/** POST /admin/request/reject/:id */
export const rejectAccountRequest = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => accountsApi.post(`/admin/request/reject/${id}`, body, config);

/** POST /admin/request/:id/document/:type */
export const requestAccountRequestDocument = (
  id: PathPart,
  type: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => accountsApi.post(`/admin/request/${id}/document/${type}`, body, config);
