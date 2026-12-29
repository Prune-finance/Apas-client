import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi, teamApi } from "./clients";
import type {
  ApprovalRulesBody,
  ApprovalRulesData,
  Me,
  TeamMember,
  TeamMeta,
  TeamRoleOption,
  InviteResponse,
} from "@/lib/data/team/types";

// Team members, roles and approval rules for a business user (not the back
// office): v2 on the accounts service (teamApi). /auth/me stays on auth v1.
// Each call returns the response's `data` (and `meta` where there is one).

type Envelope<T, M = undefined> = { status: boolean; message?: string; data: T; meta?: M };

/** GET /auth/me: the signed-in user, with their roles and privileges. */
export const fetchMe = async () =>
  (await authApi.get<Envelope<Me>>("auth/me")).data.data;

/** GET /team/members */
export const fetchTeamMembers = async (config?: AxiosRequestConfig) => {
  const res = (await teamApi.get<Envelope<TeamMember[], TeamMeta>>("team/members", config)).data;
  return { members: res.data ?? [], meta: res.meta ?? null };
};

/** PATCH /team/members/:id/role, e.g. { role: "APPROVER" } */
export const changeMemberRole = async (id: PathPart, role: string) =>
  (await teamApi.patch<Envelope<TeamMember>>(`team/members/${id}/role`, { role })).data;

/** POST /team/members/:id/deactivate */
export const deactivateMember = async (id: PathPart) =>
  (await teamApi.post<Envelope<TeamMember>>(`team/members/${id}/deactivate`)).data;

/** POST /team/members/:id/reactivate */
export const reactivateMember = async (id: PathPart) =>
  (await teamApi.post<Envelope<TeamMember>>(`team/members/${id}/reactivate`)).data;

/**
 * POST /team/invites: { emails, role }. Answers 200 even when some or all
 * emails were refused: `data.results` says how each one went.
 */
export const inviteMembers = async (emails: string[], role: string) =>
  (await teamApi.post<Envelope<InviteResponse>>("team/invites", { emails, role })).data;

/** POST /team/invites/:id/resend */
export const resendInvite = async (id: PathPart) =>
  (await teamApi.post<Envelope<TeamMember>>(`team/invites/${id}/resend`)).data;

/** DELETE /team/invites/:id */
export const cancelInvite = async (id: PathPart) =>
  (await teamApi.delete<Envelope<{ id: string }>>(`team/invites/${id}`)).data;

/** GET /team/roles */
export const fetchTeamRoleOptions = async () =>
  (await teamApi.get<Envelope<TeamRoleOption[] | { roles?: TeamRoleOption[] }>>("team/roles")).data.data;

/** GET /team/approval-rules */
export const fetchApprovalRules = async () =>
  (await teamApi.get<Envelope<ApprovalRulesData>>("team/approval-rules")).data.data;

/** PUT /team/approval-rules */
export const saveApprovalRules = async (body: ApprovalRulesBody) =>
  (await teamApi.put<Envelope<ApprovalRulesData>>("team/approval-rules", body)).data;
