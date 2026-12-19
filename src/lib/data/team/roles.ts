import dayjs from "dayjs";
import type { AdminData } from "@/lib/hooks/admins";
import type { Role } from "@/lib/hooks/roles";

/** The four roles in the design (Figma 16422:250855), in display order. */
export const ROLE_DEFS = [
  { key: "admin", title: "Admin", description: "Full access, including team, roles and limits" },
  { key: "approver", title: "Approver", description: "Approves transfers and new beneficiaries" },
  { key: "initiator", title: "Initiator", description: "Starts transfers and adds beneficiaries for approval." },
  { key: "viewer", title: "Viewer", description: "Sees transactions and downloads receipts" },
] as const;

export type RoleKey = (typeof ROLE_DEFS)[number]["key"];

/** What a role's cell says in the matrix: allowed, not allowed, or a note. */
export type Access = true | false | string;

/** "What each role can do" (Figma 16422:251366), columns Admin / Approver / Initiator / Viewer. */
export const PERMISSION_MATRIX: { section: string; rows: { label: string; access: [Access, Access, Access, Access] }[] }[] = [
  {
    section: "PAYMENTS",
    rows: [
      { label: "Start transfer", access: [true, true, true, false] },
      { label: "Approve a transfer", access: [true, true, false, false] },
      { label: "Cancel a transfer", access: [true, true, "Own only", false] },
    ],
  },
  {
    section: "BENEFICIARIES",
    rows: [
      { label: "View beneficiaries", access: [true, true, true, true] },
      { label: "Add or edit a beneficiary", access: [true, true, "Needs approval", false] },
      { label: "Approve a new beneficiary", access: [true, true, false, false] },
      { label: "Delete a beneficiary", access: [true, false, false, false] },
    ],
  },
  {
    section: "TRANSACTIONS",
    rows: [
      { label: "View transactions and receipts", access: [true, true, true, true] },
      { label: "Export CSV", access: [true, true, true, true] },
    ],
  },
  {
    section: "TEAM AND ACCOUNT",
    rows: [
      { label: "Invite and manage teammates", access: [true, false, false, false] },
      { label: "Change roles and approval rules", access: [true, false, false, false] },
      { label: "Upgrade tier and limits", access: [true, false, false, false] },
    ],
  },
];

/** The backend role matching one of the design's roles, by title. */
export function roleKeyOfTitle(title?: string | null): RoleKey | null {
  const t = (title ?? "").trim().toLowerCase();
  return ROLE_DEFS.find((r) => r.key === t || r.title.toLowerCase() === t)?.key ?? null;
}

/** Backend roles keyed by the design's roles (roles not in the design are left out). */
export function rolesByKey(roles: Role[] | undefined | null): Partial<Record<RoleKey, Role>> {
  const out: Partial<Record<RoleKey, Role>> = {};
  for (const role of roles ?? []) {
    const key = roleKeyOfTitle(role.title);
    if (key && !out[key]) out[key] = role;
  }
  return out;
}

export function roleTitle(user: AdminData): string {
  return user.roles?.[0]?.title?.trim() || "—";
}

export function memberName(user: AdminData): string {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
}

/* ---------- Status ---------- */

export type MemberStatus = "active" | "invited" | "expired" | "deactivated";

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: "Active",
  invited: "Invite pending",
  expired: "Invite expired",
  deactivated: "Deactivated",
};

/** When the invite lapses, if the backend tells us (it isn't in the documented user yet). */
export function inviteExpiry(user: AdminData): dayjs.Dayjs | null {
  const u = user as AdminData & { inviteExpiresAt?: string; expiresAt?: string; invitationExpiresAt?: string };
  const raw = u.inviteExpiresAt ?? u.invitationExpiresAt ?? u.expiresAt;
  const d = raw ? dayjs(raw) : null;
  return d?.isValid() ? d : null;
}

export function memberStatus(user: AdminData, now = dayjs()): MemberStatus {
  if (user.status === "INACTIVE") return "deactivated";
  if (user.status === "INVITE_PENDING") {
    const expiry = inviteExpiry(user);
    return expiry && expiry.isBefore(now) ? "expired" : "invited";
  }
  return "active";
}

/* ---------- Last active ---------- */

const lastLoginOf = (user: AdminData) => {
  const raw = user.lastLogin ?? user.lastLogIn;
  const d = raw ? dayjs(raw) : null;
  return d?.isValid() ? d : null;
};

/**
 * "Last active" (Figma 16422:248374): Now / Today, 9:41 AM / May 18, 2025, 2:07 PM;
 * for invites, "Invited 29 Nov" with when it expires (or expired) under it.
 */
export function lastActive(user: AdminData, now = dayjs()): { main: string; sub?: string; subDanger?: boolean } {
  const status = memberStatus(user, now);
  if (status === "invited" || status === "expired") {
    const invited = dayjs(user.createdAt);
    const main = invited.isValid() ? `Invited ${invited.format("D MMM")}` : "Invited";
    const expiry = inviteExpiry(user);
    if (!expiry) return { main };
    if (status === "expired") return { main, sub: `Expired ${expiry.format("D MMM")}`, subDanger: true };
    const days = Math.max(0, Math.ceil(expiry.diff(now, "hour") / 24));
    return { main, sub: days <= 1 ? "Expires today" : `Expires in ${days} days` };
  }
  const at = lastLoginOf(user);
  if (!at) return { main: "—" };
  if (now.diff(at, "minute") < 5) return { main: "Now" };
  if (at.isSame(now, "day")) return { main: `Today, ${at.format("h:mm A")}` };
  return { main: at.format("MMM D, YYYY, h:mm A") };
}

/* ---------- Approval rules (Figma 16422:252173) ---------- */

export interface ApprovalRules {
  approvals: 1 | 2;
  largeTransfer: { enabled: boolean; currency: string; amount: string };
  smallTransfer: { enabled: boolean; currency: string; amount: string };
  noSelfApproval: boolean;
  beneficiaryApproval: boolean;
  beneficiaryBankChange: boolean;
}

/** What the rules are until an endpoint returns the business's own. */
export const DEFAULT_RULES: ApprovalRules = {
  approvals: 1,
  largeTransfer: { enabled: false, currency: "NGN", amount: "" },
  smallTransfer: { enabled: false, currency: "NGN", amount: "" },
  noSelfApproval: true,
  beneficiaryApproval: true,
  beneficiaryBankChange: false,
};

/** Each setting the user changed, by name, so the drawer can count and badge them. */
export function changedRules(a: ApprovalRules, b: ApprovalRules): Set<string> {
  const out = new Set<string>();
  if (a.approvals !== b.approvals) out.add("approvals");
  if (JSON.stringify(a.largeTransfer) !== JSON.stringify(b.largeTransfer)) out.add("largeTransfer");
  if (JSON.stringify(a.smallTransfer) !== JSON.stringify(b.smallTransfer)) out.add("smallTransfer");
  if (a.noSelfApproval !== b.noSelfApproval) out.add("noSelfApproval");
  if (a.beneficiaryApproval !== b.beneficiaryApproval) out.add("beneficiaryApproval");
  if (a.beneficiaryBankChange !== b.beneficiaryBankChange) out.add("beneficiaryBankChange");
  return out;
}

/* ---------- Invite emails ---------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL_RE.test(value.trim());

export const domainOf = (email?: string | null) => (email?.split("@")[1] ?? "").trim().toLowerCase();

/** Splits typed or pasted text on commas, semicolons, spaces and new lines. */
export const splitEmails = (text: string) =>
  text
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
