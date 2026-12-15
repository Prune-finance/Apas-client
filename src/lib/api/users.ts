import type { AxiosRequestConfig } from "axios";
import { authApi, PathPart } from "./clients";

/** POST /auth/users/:id/<activate | deactivate | …> */
export const updateUserStatus = (
  id: string | number | undefined,
  action: string,
) => authApi.post(`/auth/users/${id}/${action}`, {});

/** POST /roles/permissions/invite: invites a team member with roles and permissions. */
export const inviteTeamMember = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "roles/permissions/invite", ...config });

/** PATCH /roles/users/:id/permissions/update */
export const updateUserPermissions = (
  userId: PathPart,
  config?: AxiosRequestConfig,
) =>
  authApi.request({
    url: `roles/users/${userId}/permissions/update`,
    ...config,
  });
