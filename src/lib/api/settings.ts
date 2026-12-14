import { accountsApi, authApi } from "./clients";

/** GET /key/secrets: the API keys. */
export const fetchApiKeys = () => authApi.get(`/key/secrets`);

/** GET /key/secrets/regenerate */
export const regenerateApiKeys = () => authApi.get(`/key/secrets/regenerate`);

/** GET /accounts/webhooks/dashboard */
export const fetchWebhooks = () =>
  accountsApi.get(`/accounts/webhooks/dashboard`);

/** PATCH /accounts/webhooks/dashboard */
export const updateWebhooks = (body: {
  eventURL: unknown;
  callbackURL: unknown;
}) => accountsApi.patch(`/accounts/webhooks/dashboard`, body);

/** POST /auth/users/add: invites a team member. */
export const inviteUser = (body: { email: unknown }) =>
  authApi.post(`/auth/users/add`, body);

/** PATCH /auth/change-password */
export const changePassword = (body: unknown) =>
  authApi.patch(`/auth/change-password`, body);
