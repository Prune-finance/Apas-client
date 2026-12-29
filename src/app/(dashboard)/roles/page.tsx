"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { IconMailOff, IconUserCog, IconUserX } from "@tabler/icons-react";
import PaginationComponent from "@/ui/components/Pagination/UserPagination";
import ModalComponent from "@/ui/components/Modal";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { useApprovalRules, useMyAccess, useTeam, useTeamRoles } from "@/lib/hooks/team";
import {
  cancelInvite,
  changeMemberRole,
  deactivateMember,
  reactivateMember,
  resendInvite,
  saveApprovalRules,
} from "@/lib/api/team";
import {
  DEFAULT_RULES,
  ROLE_DEFS,
  memberName,
  memberRoleKey,
  roleTitle,
  memberStatus,
  rulesFromApi,
  rulesToApi,
  type ApprovalRules,
  type MemberStatus,
  type RoleKey,
} from "@/lib/data/team/roles";
import type { RulePerson, TeamMember } from "@/lib/data/team/types";
import TeamTable from "@/components/team/tables/TeamTable";
import RolesTab from "@/components/team/RolesTab";
import InviteTeammatesModal from "@/components/team/forms/InviteTeammatesModal";
import ApprovalRulesDrawer, { type Person } from "@/components/team/forms/ApprovalRulesDrawer";
import plusIcon from "@/assets/icons/beneficiaries/plus.svg";
import searchIcon from "@/assets/icons/beneficiaries/search.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/team.module.scss";
import dayjs from "dayjs";

type Tab = "team" | "roles";
type Filter = "all" | "active" | "invited" | "deactivated";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "deactivated", label: "Deactivated" },
];

// "Invited" covers invites still pending and ones that have lapsed
const inFilter = (status: MemberStatus, filter: Filter) =>
  filter === "all" || status === filter || (filter === "invited" && status === "expired");

const person = (p: RulePerson): Person => {
  const name = p.name?.trim() || p.email;
  return { id: p.id, name, firstName: name.includes("@") ? name : name.split(" ")[0] };
};

const nameOf = (m: TeamMember) => memberName(m) || m.email;

/**
 * Roles and permissions for a business user (Figma 16422:248361): the team,
 * what each role can do and the approval rules. /users sends people here.
 * Endpoints (v2, business users): /team/members, /team/invites, /team/roles,
 * /team/approval-rules; privileges from GET /auth/me.
 */
function TeamAndRoles() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "roles" ? "roles" : "team";
  const { handleSuccess, handleError } = useNotification();

  // team.manage: invite and manage teammates; team.manage-rules: edit approval rules
  const { me, can, ready: accessReady } = useMyAccess();
  const canManage = accessReady && can("team.manage");
  const canEditRules = accessReady && can("team.manage-rules");

  const { members, meta, loading, error: teamError, reload, replace } = useTeam();
  const { byKey: roles } = useTeamRoles();
  // GET /team/approval-rules only once the Roles tab is opened
  const rulesState = useApprovalRules(tab === "roles");
  const rulesData = rulesState.data;
  const rules: ApprovalRules = useMemo(() => (rulesData ? rulesFromApi(rulesData) : DEFAULT_RULES), [rulesData]);

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const pageSize = Number(limit ?? 10);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [savingRules, setSavingRules] = useState(false);
  const [reminding, setReminding] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toDeactivate, setToDeactivate] = useState<TeamMember | null>(null);
  const [toCancel, setToCancel] = useState<TeamMember | null>(null);
  // a role picked in a row's menu waits here until it's confirmed
  const [toChangeRole, setToChangeRole] = useState<{ member: TeamMember; key: RoleKey } | null>(null);

  // "Invite member" in the header menu links here with ?invite=1 (once we know they may invite)
  useEffect(() => {
    if (searchParams.get("invite") !== "1" || !accessReady) return;
    if (canManage) setInviteOpen(true);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("invite");
    router.replace(params.size ? `/roles?${params}` : "/roles", { scroll: false });
  }, [searchParams, router, accessReady, canManage]);

  useEffect(() => {
    if (teamError) handleError("Couldn't load your team", apiErrorMessage(teamError));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamError]);

  const setTab = (next: Tab) => router.replace(next === "roles" ? "/roles?tab=roles" : "/roles", { scroll: false });

  const statuses = useMemo(() => new Map(members.map((m) => [m.id, memberStatus(m)])), [members]);
  // counted from the list (kept in step after each change); meta.counts until it loads
  const counts = useMemo(() => {
    if (!members.length && meta?.counts) return meta.counts;
    const c: Record<Filter, number> = { all: members.length, active: 0, invited: 0, deactivated: 0 };
    statuses.forEach((s) => (s === "expired" ? c.invited++ : c[s]++));
    return c;
  }, [members.length, statuses, meta]);

  // people per role, for the matrix: everyone who isn't deactivated
  const roleCounts = useMemo(() => {
    const c: Partial<Record<RoleKey, number>> = {};
    for (const m of members) {
      const key = memberRoleKey(m);
      if (key && statuses.get(m.id) !== "deactivated") c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [members, statuses]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        inFilter(statuses.get(m.id) ?? "active", filter) &&
        (!q || memberName(m).toLowerCase().includes(q) || m.email?.toLowerCase().includes(q)),
    );
  }, [members, statuses, filter, search]);

  // a new filter or search starts from page 1
  useEffect(() => setActive(1), [filter, search]);
  const pageRows = rows.slice((active - 1) * pageSize, active * pageSize);

  /** Runs a row action, puts the member the API returns in place, and says how it went. */
  const run = async (
    member: TeamMember,
    call: () => Promise<{ message?: string; data?: unknown }>,
    done: { title: string; text: string },
    failTitle: string,
  ) => {
    setBusyId(member.id);
    try {
      const res = await call();
      const updated = res.data as TeamMember | undefined;
      if (updated?.id && "status" in updated) replace(updated);
      else reload();
      // the approvers in the rules may have changed (role, deactivated, reactivated)
      rulesState.reload();
      handleSuccess(done.title, done.text);
      return true;
    } catch (err) {
      handleError(failTitle, apiErrorMessage(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  /** Picking a role in a row only asks; the PATCH runs once it's confirmed. */
  const askChangeRole = (m: TeamMember, key: RoleKey) => {
    if (!roles[key] || memberRoleKey(m) === key) return;
    setToChangeRole({ member: m, key });
  };

  const changeRole = async (m: TeamMember, key: RoleKey) => {
    const role = roles[key];
    if (!role) return;
    const ok = await run(m, () => changeMemberRole(m.id, role.key), { title: "Role changed", text: `${nameOf(m)} is now ${role.name}.` }, "Couldn't change the role");
    if (ok) setToChangeRole(null);
  };

  const pendingRole = toChangeRole ? roles[toChangeRole.key] : undefined;
  const pendingRoleDef = toChangeRole ? ROLE_DEFS.find((r) => r.key === toChangeRole.key) : undefined;
  const changeRoleText = toChangeRole
    ? `Are you sure you want to change ${nameOf(toChangeRole.member)}'s role from ${
        roleTitle(toChangeRole.member) || "their current role"
      } to ${pendingRole?.name ?? pendingRoleDef?.title}? ${pendingRole?.description || pendingRoleDef?.description || ""}`.trim()
    : "";

  const deactivate = async (m: TeamMember) => {
    const ok = await run(m, () => deactivateMember(m.id), { title: "Deactivated", text: `${nameOf(m)} can no longer sign in.` }, "Couldn't deactivate");
    if (ok) setToDeactivate(null);
  };

  const reactivate = (m: TeamMember) =>
    run(m, () => reactivateMember(m.id), { title: "Reactivated", text: `${nameOf(m)} can sign in again.` }, "Couldn't reactivate");

  const resend = (m: TeamMember) =>
    run(m, () => resendInvite(m.id), { title: "Invitation sent again", text: `We've emailed ${m.email} a new invite.` }, "Couldn't resend the invite");

  const cancel = async (m: TeamMember) => {
    setBusyId(m.id);
    try {
      await cancelInvite(m.id);
      handleSuccess("Invitation cancelled", `${m.email} can no longer use the invite.`);
      setToCancel(null);
      reload();
      rulesState.reload(); // they may have been listed as an invited approver
    } catch (err) {
      handleError("Couldn't cancel the invite", apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  // "Send a reminder" in the rules drawer: the same invite, sent again
  const remind = async (p: Person) => {
    setReminding(p.id);
    try {
      await resendInvite(p.id);
      handleSuccess("Reminder sent", `We've emailed ${p.name} their invite again.`);
    } catch (err) {
      handleError("Couldn't send the reminder", apiErrorMessage(err));
    } finally {
      setReminding(null);
    }
  };

  const saveRules = async (draft: ApprovalRules) => {
    setSavingRules(true);
    try {
      const res = await saveApprovalRules(rulesToApi(draft));
      if (res.data) rulesState.set(res.data);
      else rulesState.reload();
      handleSuccess("Approval rules saved", res.message || "They apply to transfers started from now on.");
      return true;
    } catch (err) {
      handleError("Couldn't save the approval rules", apiErrorMessage(err));
      return false;
    } finally {
      setSavingRules(false);
    }
  };

  const approvers = (rulesData?.approvers?.active ?? []).map(person);
  const invitedApprovers = (rulesData?.approvers?.invited ?? []).map(person);
  const warnings = (rulesData?.warnings ?? []).map((w) => w.message).filter(Boolean);
  const changedAt = rulesData?.lastChanged?.at ? dayjs(rulesData.lastChanged.at) : null;
  const changedBy = rulesData?.lastChanged?.by;
  const lastChanged =
    changedBy || changedAt?.isValid()
      ? `Last changed${changedBy ? ` by ${changedBy}` : ""}${changedAt?.isValid() ? ` on ${changedAt.format("D MMM YYYY, h:mm A")}` : ""}.`
      : undefined;

  return (
    <div className={list.page}>
      <div className={list.top}>
        <div className={list.titleBlock}>
          <h1>Roles and permissions</h1>
          <p>Who is on your team, what each person can do, and who approves payments.</p>
        </div>
        {canManage && (
          <button type="button" className={`${styles.inviteBtn} ${list.focusRing}`} onClick={() => setInviteOpen(true)}>
            <Image src={plusIcon} alt="" width={24} height={24} />
            Invite teammates
          </button>
        )}
      </div>

      <div className={styles.segmented} role="tablist" aria-label="Team and roles">
        <button type="button" role="tab" aria-selected={tab === "team"} className={styles.segment} onClick={() => setTab("team")}>
          Team member <span>{loading && !members.length ? "…" : counts.all}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === "roles"} className={styles.segment} onClick={() => setTab("roles")}>
          Roles <span>{ROLE_DEFS.length}</span>
        </button>
      </div>

      {tab === "team" ? (
        <div role="tabpanel">
          <div className={styles.teamFilters}>
            <div className={styles.chips} role="radiogroup" aria-label="Status">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  role="radio"
                  aria-checked={filter === f.value}
                  className={`${list.tab} ${filter === f.value ? list.tabActive : ""} ${list.focusRing}`}
                  onClick={() => setFilter(f.value)}
                >
                  {f.label}
                  <span className={list.count}>{loading && !members.length ? "…" : counts[f.value]}</span>
                </button>
              ))}
            </div>
            <label className={`${list.search} ${styles.teamSearch}`}>
              <Image src={searchIcon} alt="" width={20} height={20} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email"
                aria-label="Search name or email"
              />
            </label>
          </div>

          <div className={list.tableWrap}>
            <TeamTable
              rows={pageRows}
              loading={loading && !members.length}
              filtered={filter !== "all" || !!search.trim()}
              available={roles}
              busyId={busyId}
              onChangeRole={askChangeRole}
              onResend={resend}
              onCancelInvite={setToCancel}
              onDeactivate={setToDeactivate}
              onReactivate={reactivate}
            />
          </div>

          <PaginationComponent
            active={active}
            setActive={setActive}
            limit={limit}
            setLimit={(v) => {
              setLimit(v);
              setActive(1);
            }}
            total={Math.max(1, Math.ceil(rows.length / pageSize))}
          />
        </div>
      ) : (
        <div role="tabpanel">
          <RolesTab
            rules={rules}
            summaryLines={rulesData?.summary}
            warnings={warnings}
            loading={rulesState.loading && !rulesData}
            failed={!!rulesState.error && !rulesData}
            onRetry={rulesState.reload}
            counts={roleCounts}
            onEditRules={canEditRules && rulesData ? () => setRulesOpen(true) : undefined}
          />
        </div>
      )}

      <InviteTeammatesModal
        opened={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={() => {
          reload();
          rulesState.reload(); // a new Approver or Admin shows as invited there
        }}
        roles={roles}
        companyName={me?.company?.name}
        businessDomain={meta?.businessDomain}
        myEmail={me?.email}
      />

      <ApprovalRulesDrawer
        opened={rulesOpen}
        onClose={() => setRulesOpen(false)}
        rules={rules}
        onSave={saveRules}
        saving={savingRules}
        approvers={approvers}
        invitedApprovers={invitedApprovers}
        onRemind={remind}
        reminding={reminding}
        warnings={warnings}
        lastChanged={lastChanged}
      />

      <ModalComponent
        opened={!!toChangeRole}
        close={() => !busyId && setToChangeRole(null)}
        icon={<IconUserCog color="#596603" />}
        color="#FBFEE6"
        title="Change role"
        text={changeRoleText}
        customApproveMessage="Yes, change role"
        action={() => toChangeRole && changeRole(toChangeRole.member, toChangeRole.key)}
        processing={!!busyId}
        size={400}
        // the modal would otherwise clear PrimaryBtn's own dark text
        btnColor="var(--prune-text-gray-800)"
      />

      <ModalComponent
        opened={!!toDeactivate}
        close={() => !busyId && setToDeactivate(null)}
        icon={<IconUserX color="#D92D20" />}
        color="#FEF3F2"
        title="Deactivate teammate"
        text={
          toDeactivate
            ? `${memberName(toDeactivate) || toDeactivate.email} won't be able to sign in. You can reactivate them later.`
            : ""
        }
        customApproveMessage="Yes, deactivate"
        action={() => toDeactivate && deactivate(toDeactivate)}
        processing={!!busyId}
        size={400}
        btnBg="#D92D20"
        btnColor="#fff"
      />

      <ModalComponent
        opened={!!toCancel}
        close={() => !busyId && setToCancel(null)}
        icon={<IconMailOff color="#D92D20" />}
        color="#FEF3F2"
        title="Cancel invite"
        text={toCancel ? `${toCancel.email} won't be able to join with this invite. You can invite them again later.` : ""}
        customApproveMessage="Yes, cancel invite"
        action={() => toCancel && cancel(toCancel)}
        processing={!!busyId}
        size={400}
        btnBg="#D92D20"
        btnColor="#fff"
      />
    </div>
  );
}

export default function RolesPage() {
  return (
    <Suspense>
      <TeamAndRoles />
    </Suspense>
  );
}
