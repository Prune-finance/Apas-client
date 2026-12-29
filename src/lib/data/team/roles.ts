import dayjs from "dayjs";
import type { ApprovalRulesBody, ApprovalRulesData, TeamMember, TeamRoleOption } from "./types";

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

/** One of the design's roles, from a backend key ("APPROVER") or name ("Approver"). */
export function roleKeyOf(value?: string | null): RoleKey | null {
  const t = (value ?? "").trim().toLowerCase();
  return ROLE_DEFS.find((r) => r.key === t || r.title.toLowerCase() === t)?.key ?? null;
}

/**
 * GET /team/roles keyed by the design's roles (others are left out). The
 * backend key ("APPROVER") is what PATCH /role and POST /invites take.
 */
export function rolesByKey(roles: TeamRoleOption[] | undefined | null): Partial<Record<RoleKey, TeamRoleOption>> {
  const out: Partial<Record<RoleKey, TeamRoleOption>> = {};
  for (const role of roles ?? []) {
    const key = roleKeyOf(role.key) ?? roleKeyOf(role.name);
    if (key && !out[key]) out[key] = role;
  }
  return out;
}

export const roleTitle = (m: TeamMember) => m.role?.name?.trim() || "—";
export const memberRoleKey = (m: TeamMember) => roleKeyOf(m.role?.key) ?? roleKeyOf(m.role?.name);

/** The member's name; an invite not yet accepted has none (null). */
export function memberName(m: TeamMember): string {
  return (m.name ?? [m.firstName, m.lastName].filter(Boolean).join(" ")).trim();
}

/** What the backend allows on this row (CHANGE_ROLE, DEACTIVATE…). */
export const canDo = (m: TeamMember, action: string) => (m.actions as string[] | undefined)?.includes(action) ?? false;

/* ---------- Status ---------- */

export type MemberStatus = "active" | "invited" | "expired" | "deactivated";

export const STATUS_LABEL: Record<MemberStatus, string> = {
  active: "Active",
  invited: "Invite pending",
  expired: "Invite expired",
  deactivated: "Deactivated",
};

export function inviteExpiry(m: TeamMember): dayjs.Dayjs | null {
  const d = m.invite?.expiresAt ? dayjs(m.invite.expiresAt) : null;
  return d?.isValid() ? d : null;
}

export function memberStatus(m: TeamMember, now = dayjs()): MemberStatus {
  const s = (m.status ?? "").toUpperCase();
  if (s === "DEACTIVATED" || s === "INACTIVE") return "deactivated";
  if (s.startsWith("INVITE")) {
    if (s.includes("EXPIRED")) return "expired";
    const expiry = inviteExpiry(m);
    return expiry && expiry.isBefore(now) ? "expired" : "invited";
  }
  return "active";
}

/* ---------- Last active ---------- */

/**
 * "Last active" (Figma 16422:248374): Now / Today, 9:41 AM / May 18, 2025, 2:07 PM;
 * for invites, "Invited 29 Nov" with when it expires (or expired) under it.
 */
export function lastActive(m: TeamMember, now = dayjs()): { main: string; sub?: string; subDanger?: boolean } {
  const status = memberStatus(m, now);
  if (status === "invited" || status === "expired") {
    const invited = dayjs(m.invite?.invitedAt ?? m.createdAt);
    const main = invited.isValid() ? `Invited ${invited.format("D MMM")}` : "Invited";
    const expiry = inviteExpiry(m);
    if (!expiry) return { main };
    if (status === "expired") return { main, sub: `Expired ${expiry.format("D MMM")}`, subDanger: true };
    const days = Math.max(0, Math.ceil(expiry.diff(now, "hour") / 24));
    return { main, sub: days <= 1 ? "Expires today" : `Expires in ${days} days` };
  }
  const at = m.lastActiveAt ? dayjs(m.lastActiveAt) : null;
  if (!at?.isValid()) return { main: "—" };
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

/** What the drawer starts from until GET /team/approval-rules answers. */
export const DEFAULT_RULES: ApprovalRules = {
  approvals: 1,
  largeTransfer: { enabled: false, currency: "NGN", amount: "" },
  smallTransfer: { enabled: false, currency: "NGN", amount: "" },
  noSelfApproval: true,
  beneficiaryApproval: true,
  beneficiaryBankChange: false,
};

/** "10000.00" → "10,000" (the drawer's amount box shows it grouped). */
const groupAmount = (raw?: string | null) => {
  if (!raw) return "";
  const [whole, dec = ""] = raw.replace(/[^\d.]/g, "").split(".");
  const trimmed = dec.replace(/0+$/, "");
  const grouped = whole.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return trimmed ? `${grouped}.${trimmed}` : grouped;
};

/** GET /team/approval-rules → what the drawer edits. */
export function rulesFromApi(d: ApprovalRulesData): ApprovalRules {
  return {
    approvals: d.approvalsRequired >= 2 ? 2 : 1,
    largeTransfer: {
      enabled: !!d.largeAmountEnabled,
      currency: d.largeAmount?.currency || DEFAULT_RULES.largeTransfer.currency,
      amount: groupAmount(d.largeAmount?.amount),
    },
    smallTransfer: {
      enabled: !!d.smallAmountEnabled,
      currency: d.smallAmount?.currency || DEFAULT_RULES.smallTransfer.currency,
      amount: groupAmount(d.smallAmount?.amount),
    },
    noSelfApproval: !!d.blockSelfApproval,
    beneficiaryApproval: !!d.approveNewBeneficiaries,
    beneficiaryBankChange: !!d.approveNewBeneficiaries && !!d.approveBeneficiaryChanges,
  };
}

/** What the drawer edits → PUT /team/approval-rules. An amount is only sent when its rule is on. */
export function rulesToApi(r: ApprovalRules): ApprovalRulesBody {
  const money = (t: ApprovalRules["largeTransfer"]) =>
    t.enabled ? { amount: t.amount.replace(/,/g, ""), currency: t.currency } : null;
  return {
    approvalsRequired: r.approvals,
    largeAmountEnabled: r.largeTransfer.enabled,
    largeAmount: money(r.largeTransfer),
    smallAmountEnabled: r.smallTransfer.enabled,
    smallAmount: money(r.smallTransfer),
    blockSelfApproval: r.noSelfApproval,
    approveNewBeneficiaries: r.beneficiaryApproval,
    // only meaningful while new beneficiaries need approval
    approveBeneficiaryChanges: r.beneficiaryApproval && r.beneficiaryBankChange,
  };
}

/** Why the rules can't be saved yet, if anything (an amount turned on but left empty). */
export function rulesProblem(r: ApprovalRules): string | null {
  const empty = (t: ApprovalRules["largeTransfer"]) => t.enabled && !(Number(t.amount.replace(/,/g, "")) > 0);
  if (empty(r.largeTransfer)) return "Enter the large transfer amount.";
  if (empty(r.smallTransfer)) return "Enter the small transfer amount.";
  const large = Number(r.largeTransfer.amount.replace(/,/g, ""));
  const small = Number(r.smallTransfer.amount.replace(/,/g, ""));
  if (r.largeTransfer.enabled && r.smallTransfer.enabled && r.largeTransfer.currency === r.smallTransfer.currency && small >= large)
    return "The small transfer amount must be below the large transfer amount.";
  return null;
}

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
