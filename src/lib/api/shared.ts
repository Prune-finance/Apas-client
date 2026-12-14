import { authApi } from "./clients";

// Calls used by more than one feature.

/** POST /auth/upload: uploads a file, the answer holds its url. */
export const uploadFile = (formData: FormData) =>
  authApi.post(`/auth/upload`, formData);

/** POST /<entity>/upload, e.g. /admin/upload. */
export const uploadFileAs = (entity: string, formData: FormData) =>
  authApi.post(`/${entity}/upload`, formData);

/** POST /key/secrets/live/request: asks for live API keys from a date. */
export const requestLiveKeys = (body: { date: Date | null }) =>
  authApi.post(`/key/secrets/live/request`, body);
