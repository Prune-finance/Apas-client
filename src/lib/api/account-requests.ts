import { accountsApi } from "./clients";

type Id = string | number | undefined;

/** POST /accounts/dashboard/requests/:id/document/upload */
export const uploadRequestDocuments = (id: Id, body: unknown) =>
  accountsApi.post(`/accounts/dashboard/requests/${id}/document/upload`, body);

/** PATCH /accounts/requests/:id/cancel */
export const cancelAccountRequest = (id: Id) =>
  accountsApi.patch(`/accounts/requests/${id}/cancel`, {});
