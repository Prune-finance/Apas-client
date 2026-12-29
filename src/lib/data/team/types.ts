/** Shapes from the team endpoints (src/lib/api/team.ts). */

/** What the backend lets the signed-in user do to a member (GET /team/members). */
export type MemberAction = "CHANGE_ROLE" | "DEACTIVATE" | "REACTIVATE" | "RESEND_INVITE" | "CANCEL_INVITE";

export interface TeamMember {
  id: string;
  /** null until an invite is accepted */
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string;
  /** a signed link to their photo (expires); null when they haven't added one */
  avatarUrl?: string | null;
  isYou: boolean;
  role: { key: string; name: string } | null;
  /** ACTIVE, INVITE_PENDING, DEACTIVATED (anything else is shown as active) */
  status: string;
  lastActiveAt: string | null;
  invite: { invitedAt: string; expiresAt: string; invitedBy: string | null } | null;
  actions: MemberAction[] | string[];
  createdAt: string;
}

export interface TeamMeta {
  total: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  counts?: { all: number; active: number; invited: number; deactivated: number };
  /** the business's email domain: invites to other domains get a warning */
  businessDomain?: string | null;
}

/** A role from GET /team/roles. Only key and name are relied on. */
export interface TeamRoleOption {
  key: string;
  name: string;
  description?: string;
}

/** GET /auth/me (business user) */
export interface Me {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  status?: string;
  company?: { name: string; id?: string };
  companyId?: string;
  permissions?: string[];
  /** e.g. "team.manage", "team.manage-rules", "transfers.approve" */
  privileges?: string[];
  /** e.g. ["Admin"] */
  roles?: string[];
  twoFactorEnabled?: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  /** /auth/me: the business's plan tier, e.g. { key: "TIER_1", name: "Tier 1" } */
  tier?: { key: string; name: string } | null;
  fullName?: string | null;
  avatarUrl?: string | null;
  timezone?: string | null;
  dateFormat?: string | null;
}

export type Money = { amount: string; currency: string };

/** PUT /team/approval-rules */
export interface ApprovalRulesBody {
  approvalsRequired: number;
  largeAmountEnabled: boolean;
  largeAmount: Money | null;
  smallAmountEnabled: boolean;
  smallAmount: Money | null;
  blockSelfApproval: boolean;
  approveNewBeneficiaries: boolean;
  approveBeneficiaryChanges: boolean;
}

export type RulePerson = { id: string; name: string; email: string };

/** GET /team/approval-rules (and the PUT's answer) */
export interface ApprovalRulesData extends ApprovalRulesBody {
  /** the rules in words, e.g. "Every transfer needs 1 approval" */
  summary?: string[];
  approvers?: { active: RulePerson[]; invited: RulePerson[] };
  warnings?: { code: string; message: string; approversNeeded?: number; approversNow?: number }[];
  lastChanged?: { by: string | null; at: string | null } | null;
}

/** POST /team/invites → data: how each email went. A 200 can still mean nobody was invited. */
export interface InviteResult {
  email: string;
  /** set when an invite was created */
  id: string | null;
  /** e.g. "CANT_INVITE"; anything without an id is a failure */
  outcome: string;
  message?: string;
  outsideBusinessDomain?: boolean;
}

export interface InviteResponse {
  role?: { key: string; name: string };
  invited?: number;
  results?: InviteResult[];
}
