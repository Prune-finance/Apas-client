import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchApprovalRules, fetchMe, fetchTeamMembers, fetchTeamRoleOptions } from "@/lib/api/team";
import type { ApprovalRulesData, Me, TeamMember, TeamMeta, TeamRoleOption } from "@/lib/data/team/types";
import { rolesByKey } from "@/lib/data/team/roles";
import User from "@/lib/store/user";

/**
 * Everyone on the team: GET /team/members. A team is small, but if the
 * backend pages it, the other pages are fetched too (same page size).
 */
export function useTeam() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [meta, setMeta] = useState<TeamMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    try {
      const first = await fetchTeamMembers();
      let all = first.members;
      const pages = first.meta?.totalPages ?? 1;
      if (pages > 1) {
        const rest = await Promise.all(
          Array.from({ length: pages - 1 }, (_, i) =>
            fetchTeamMembers({ params: { pageNumber: i + 2, pageSize: first.meta?.pageSize } }),
          ),
        );
        all = [...all, ...rest.flatMap((r) => r.members)];
      }
      if (id !== request.current) return;
      const seen = new Set<string>();
      setMembers(all.filter((m) => !seen.has(m.id) && !!seen.add(m.id)));
      setMeta(first.meta);
      setError(null);
    } catch (err) {
      if (id === request.current) setError(err);
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Puts a changed member (from PATCH/POST answers) in place without a refetch. */
  const replace = useCallback((member: TeamMember) => {
    setMembers((list) => list.map((m) => (m.id === member.id ? { ...m, ...member } : m)));
  }, []);

  return { members, meta, loading, error, reload: load, replace };
}

/** The roles a member can have (GET /team/roles), keyed by the design's Admin / Approver / Initiator / Viewer. */
export function useTeamRoles() {
  const [roles, setRoles] = useState<TeamRoleOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    fetchTeamRoleOptions()
      .then((data) => {
        if (!live) return;
        // a list, or { roles: [...] }; strings are taken as the key and the name
        const list = (Array.isArray(data) ? data : data?.roles ?? []) as (TeamRoleOption | string)[];
        setRoles(list.map((r) => (typeof r === "string" ? { key: r, name: r } : r)));
      })
      .catch(() => live && setRoles([]))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  const byKey = useMemo(() => rolesByKey(roles), [roles]);
  return { roles, byKey, loading };
}

/**
 * GET /team/approval-rules; `set` takes the PUT's answer. Nothing is called
 * until `enabled` (the Roles tab is opened); before that, `reload` does nothing:
 * the first load will be fresh anyway.
 */
export function useApprovalRules(enabled = true) {
  const [data, setData] = useState<ApprovalRulesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    started.current = true;
    setLoading(true);
    try {
      setData(await fetchApprovalRules());
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled && !started.current) load();
  }, [enabled, load]);

  const reload = useCallback(() => {
    if (started.current) load();
  }, [load]);

  return { data, loading, error, reload, set: setData };
}

/**
 * The signed-in user's privileges, fresh from GET /auth/me (the copy stored at
 * sign-in may be older, e.g. after a role change). Also refreshes the store.
 * Hiding buttons is only for a tidy screen: the backend checks the same
 * privileges, and each member's `actions` say what is allowed on that row.
 */
export function useMyAccess() {
  const stored = User((s) => s.user);
  const setUser = User((s) => s.setUser);
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    fetchMe()
      .then((fresh) => {
        if (!live || !fresh) return;
        setMe(fresh);
        const current = User.getState().user;
        if (current) setUser({ ...current, ...fresh } as typeof current);
      })
      .catch(() => {
        // fall back to the stored copy
      })
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [setUser]);

  const privileges = useMemo(() => me?.privileges ?? (ready ? stored?.privileges ?? [] : []), [me, ready, stored]);
  const can = useCallback((p: string) => privileges.includes(p), [privileges]);
  return { me: me ?? stored, ready, privileges, can };
}
