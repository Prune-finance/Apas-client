import { payoutsApi } from "./clients";

type Id = string | number | undefined;

/** POST /payout/debit/request */
export const postDebitRequest = (body: unknown) =>
  payoutsApi.post(`/payout/debit/request`, body);

/** POST /payout/debit/request/:id/cancel */
export const cancelDebitRequest = (id: Id, body: { reason: unknown }) =>
  payoutsApi.post(`/payout/debit/request/${id}/cancel`, body);
