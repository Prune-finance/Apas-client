import { accountsApi, authApi, sendMoneyApi } from "./clients";
import type { BusinessSettings, BusinessSettingsBody, LimitsSettings } from "@/lib/data/settings/types";
import type { UserData } from "@/lib/hooks/admins";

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

/** POST /v1/auth/forgot-password: emails the user a 6-digit code to change their password. */
export const requestPasswordCode = (email: string) => authApi.post(`/auth/forgot-password`, { email });

/** POST /v1/auth/reset-password: the emailed code (sent as a string, so a leading 0 is kept) and the new password. */
export const resetPassword = (body: { email: string; code: string; password: string }) =>
  authApi.post(`/auth/reset-password`, { email: body.email, token: body.code.trim(), password: body.password });

// ---------- Account Settings → Business (accounts service, v2) ----------

type BusinessEnvelope = { status: boolean; message?: string; data: BusinessSettings };

/** GET /v2/settings/business */
export const fetchBusinessSettings = async () =>
  (await sendMoneyApi.get<BusinessEnvelope>("/settings/business")).data.data;

/** PATCH /v2/settings/business: the editable details; answers with the saved business. */
export const updateBusinessSettings = async (body: BusinessSettingsBody) =>
  (await sendMoneyApi.patch<BusinessEnvelope>("/settings/business", body)).data.data;

/** POST /v2/settings/business/logo: the logo file as form data ("file"). */
export const uploadBusinessLogo = async (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return (await sendMoneyApi.post<BusinessEnvelope>("/settings/business/logo", body)).data.data;
};

/** DELETE /v2/settings/business/logo */
export const removeBusinessLogo = async () =>
  (await sendMoneyApi.delete<BusinessEnvelope>("/settings/business/logo")).data.data;

// ---------- Account Settings → My Profile (auth service, v1) ----------

/** PATCH /v1/auth/me: the signed-in user's own name and display preferences. */
export interface ProfileBody {
  fullName: string;
  timezone: string;
  dateFormat: string;
}

/** Answers with the updated user where the API sends it back. */
export const updateProfile = async (body: ProfileBody) =>
  (await authApi.patch<{ status: boolean; message?: string; data?: Partial<UserData> | null }>("auth/me", body)).data
    .data ?? null;

type ProfileEnvelope = { status: boolean; message?: string; data?: Partial<UserData> | null };

/** POST /v1/auth/me/picture: the picture file as form data ("file"); answers with the profile. */
export const uploadProfilePicture = async (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return (await authApi.post<ProfileEnvelope>("auth/me/picture", body)).data.data ?? null;
};

/** DELETE /v1/auth/me/picture */
export const removeProfilePicture = async () =>
  (await authApi.delete<ProfileEnvelope>("auth/me/picture")).data.data ?? null;

// ---------- Account Settings → Security → Authenticator (auth service, v1) ----------

export interface TwoFactorStatus {
  enabled: boolean;
  enabledAt: string | null;
  backupCodesRemaining: number | null;
}

/** GET /v1/auth/2fa */
export const fetchTwoFactorStatus = async () =>
  (await authApi.get<{ data: TwoFactorStatus }>("auth/2fa")).data.data;

/** POST /v1/auth/2fa/change: password + a code from the current app; answers with the new app's QR code. */
export const startAuthenticatorChange = async (body: { password: string; code: string }) =>
  (
    await authApi.post<{
      message?: string;
      data: { qrCode: string; otpauthUrl?: string; manualKey: string; expiresAt?: string | null };
    }>("auth/2fa/change", body)
  ).data.data;

/** POST /v1/auth/2fa/change/confirm: a code from the new app; answers with the new backup codes. */
export const confirmAuthenticatorChange = async (code: string) =>
  (await authApi.post<{ data: TwoFactorStatus & { backupCodes?: string[] } }>("auth/2fa/change/confirm", { code })).data
    .data;

// ---------- Account Settings → Limits (accounts service, v2) ----------

/** GET /v2/settings/limits: the tier's limits and how much is used today and this month. */
export const fetchLimits = async () =>
  (await sendMoneyApi.get<{ data: LimitsSettings }>("/settings/limits")).data.data;
