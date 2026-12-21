"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { IconUserX } from "@tabler/icons-react";
import PaginationComponent from "@/ui/components/Pagination/UserPagination";
import ModalComponent from "@/ui/components/Modal";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import User from "@/lib/store/user";
import type { AdminData } from "@/lib/hooks/admins";
import { useTeam, useTeamRoles } from "@/lib/hooks/team";
import { updateUserPermissions, updateUserStatus } from "@/lib/api/users";
import {
  DEFAULT_RULES,
  ROLE_DEFS,
  memberName,
  memberStatus,
  roleKeyOfTitle,
  roleTitle,
  type ApprovalRules,
  type MemberStatus,
  type RoleKey,
} from "@/lib/data/team/roles";
import TeamTable from "@/components/team/tables/TeamTable";
import RolesTab from "@/components/team/RolesTab";
import InviteTeammatesModal from "@/components/team/forms/InviteTeammatesModal";
import ApprovalRulesDrawer, { type Person } from "@/components/team/forms/ApprovalRulesDrawer";
import plusIcon from "@/assets/icons/beneficiaries/plus.svg";
import searchIcon from "@/assets/icons/beneficiaries/search.svg";
import list from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/team/styles/team.module.scss";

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

const person = (u: AdminData): Person => {
  const name = memberName(u) || u.email;
  return { id: u.id, name, firstName: u.firstName?.trim() || name };
};

/**
 * Roles and permissions (Figma 16422:248361): the team, what each role can do
 * and the approval rules, in one place. /users sends people here.
 */
function TeamAndRoles() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab: Tab = searchParams.get("tab") === "roles" ? "roles" : "team";
  const { handleSuccess, handleError, handleInfo } = useNotification();
  const me = User((s) => s.user);

  const { members, loading, reload } = useTeam();
  const { byKey: roles } = useTeamRoles();

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const pageSize = Number(limit ?? 10);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  // the rules as they stand: there is no endpoint to read or save them yet
  const rules: ApprovalRules = DEFAULT_RULES;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toDeactivate, setToDeactivate] = useState<AdminData | null>(null);

  // "Invite member" in the header menu links here with ?invite=1
  useEffect(() => {
    if (searchParams.get("invite") !== "1") return;
    setInviteOpen(true);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("invite");
    router.replace(params.size ? `/roles?${params}` : "/roles", { scroll: false });
  }, [searchParams, router]);

  const setTab = (next: Tab) => router.replace(next === "roles" ? "/roles?tab=roles" : "/roles", { scroll: false });

  const statuses = useMemo(() => new Map(members.map((u) => [u.id, memberStatus(u)])), [members]);
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: members.length, active: 0, invited: 0, deactivated: 0 };
    statuses.forEach((s) => (s === "expired" ? c.invited++ : c[s]++));
    return c;
  }, [members.length, statuses]);

  // people per role, for the matrix: everyone who isn't deactivated
  const roleCounts = useMemo(() => {
    const c: Partial<Record<RoleKey, number>> = {};
    for (const u of members) {
      const key = roleKeyOfTitle(roleTitle(u));
      if (key && statuses.get(u.id) !== "deactivated") c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [members, statuses]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter(
      (u) =>
        inFilter(statuses.get(u.id) ?? "active", filter) &&
        (!q || memberName(u).toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)),
    );
  }, [members, statuses, filter, search]);

  // a new filter or search starts from page 1
  useEffect(() => setActive(1), [filter, search]);
  const pageRows = rows.slice((active - 1) * pageSize, active * pageSize);

  const myRole = useMemo(() => {
    const mine = members.find((u) => u.id === me?.id || (me?.email && u.email?.toLowerCase() === me.email.toLowerCase()));
    return mine ? roleKeyOfTitle(roleTitle(mine)) : null;
  }, [members, me]);
  // only Admins manage the team; a role we can't place leaves it to the backend to decide
  const canManage = myRole === null || myRole === "admin";

  // approvers for the rules drawer's warning
  const isApprover = (u: AdminData) => ["admin", "approver"].includes(roleKeyOfTitle(roleTitle(u)) ?? "");
  const approvers = members.filter((u) => isApprover(u) && statuses.get(u.id) === "active").map(person);
  const invitedApprovers = members.filter((u) => isApprover(u) && statuses.get(u.id) === "invited").map(person);

  const changeRole = async (user: AdminData, key: RoleKey) => {
    const role = roles[key];
    if (!role) return;
    setBusyId(user.id);
    try {
      await updateUserPermissions(user.id, {
        method: "PATCH",
        data: { roles: [role.id], permissions: (role.permissions ?? []).map((p) => p.id) },
      });
      handleSuccess("Role changed", `${memberName(user) || user.email} is now ${role.title}.`);
      reload();
    } catch (err) {
      handleError("Couldn't change the role", parseError(err));
    } finally {
      setBusyId(null);
    }
  };

  const setStatus = async (user: AdminData, action: "activate" | "deactivate") => {
    setBusyId(user.id);
    try {
      await updateUserStatus(user.id, action);
      const name = memberName(user) || user.email;
      handleSuccess(action === "activate" ? "Reactivated" : "Deactivated", `${name} ${action === "activate" ? "can sign in again" : "can no longer sign in"}.`);
      setToDeactivate(null);
      reload();
    } catch (err) {
      handleError(action === "activate" ? "Couldn't reactivate" : "Couldn't deactivate", parseError(err));
    } finally {
      setBusyId(null);
    }
  };

  // no endpoints for these yet: say so rather than pretend
  const resend = (user: AdminData) =>
    handleInfo("Resending isn't available yet", `${user.email} can still use the invite we sent, until it expires.`);
  const remind = (p: Person) => handleInfo("Reminders aren't available yet", `${p.name} can still use the invite we sent.`);
  const saveRules = () => {
    handleInfo("Approval rules can't be saved yet", "Your changes weren't saved. We'll switch this on soon.");
    return false;
  };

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
              meId={me?.id}
              meEmail={me?.email}
              available={canManage ? roles : {}}
              busyId={busyId}
              onChangeRole={changeRole}
              onResend={resend}
              onDeactivate={setToDeactivate}
              onReactivate={(u) => setStatus(u, "activate")}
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
          <RolesTab rules={rules} counts={roleCounts} onEditRules={canManage ? () => setRulesOpen(true) : undefined} />
        </div>
      )}

      <InviteTeammatesModal
        opened={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={reload}
        roles={roles}
        companyName={me?.company?.name}
        myEmail={me?.email}
      />

      <ApprovalRulesDrawer
        opened={rulesOpen}
        onClose={() => setRulesOpen(false)}
        rules={rules}
        onSave={saveRules}
        approvers={approvers}
        invitedApprovers={invitedApprovers}
        onRemind={remind}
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
        action={() => toDeactivate && setStatus(toDeactivate, "deactivate")}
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
