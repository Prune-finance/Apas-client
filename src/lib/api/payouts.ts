import { accountsApi, payoutsApi } from "./clients";

type Id = string | number | undefined;

/** GET /accounts/payout/request: asks for payouts to be enabled. */
export const requestPayoutAccess = () =>
  accountsApi.get(`/accounts/payout/request`);

/** PATCH /payout/transactions/:id/cancel */
export const cancelPayout = (id: Id, body: { reason: unknown }) =>
  payoutsApi.patch(`/payout/transactions/${id}/cancel`, body);

/** POST /payout/transactions/:id/<type>: raises an inquiry on a payout. */
export const createPayoutInquiry = (
  trxId: Id,
  type: string | undefined,
  body: unknown,
) => payoutsApi.post(`/payout/transactions/${trxId}/${type}`, body);

/** POST /admin/transaction/requests/:id/<approve | reject> */
export const respondToTransactionRequest = (
  id: Id,
  type: string,
  body: unknown,
) => payoutsApi.post(`/admin/transaction/requests/${id}/${type}`, body);

/** PUT /payout/inquiries/:id/message */
export const sendInquiryMessage = (id: Id, body: unknown) =>
  payoutsApi.put(`/payout/inquiries/${id}/message`, body);

/** PATCH /payout/inquiries/:id/<type>, e.g. close / reopen */
export const updateInquiryStatus = (id: Id, type: string) =>
  payoutsApi.patch(`/payout/inquiries/${id}/${type}`, {});
