import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchTeamUsers } from "@/lib/api/admins";
import { fetchRoles } from "@/lib/api/roles";
import type { AdminData } from "@/lib/hooks/admins";
import type { Role } from "@/lib/hooks/roles";
import { rolesByKey } from "@/lib/data/team/roles";

// a team is small: one page of each list covers it
const TEAM_PAGE = { page: 1, limit: 100 };

/**
 * Everyone on the team: GET /auth/users?status=active (active and invited)
 * and ?status=inactive (deactivated), merged.
 */
export function useTeam() {
  const [members, setMembers] = useState<AdminData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    try {
      const [active, inactive] = await Promise.all(
        ["active", "inactive"].map((status) =>
          fetchTeamUsers({ params: { status, ...TEAM_PAGE } }).then((res) => (res.data?.data ?? []) as AdminData[]),
        ),
      );
      if (id !== request.current) return;
      // a user can't be in both, but don't list anyone twice
      const seen = new Set<string>();
      setMembers([...active, ...inactive].filter((u) => !seen.has(u.id) && !!seen.add(u.id)));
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

  return { members, loading, error, reload: load };
}

/** The business's roles (GET /roles), keyed by the design's Admin / Approver / Initiator / Viewer. */
export function useTeamRoles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    fetchRoles({ params: { page: 1, limit: 100 } })
      .then((res) => live && setRoles((res.data?.data ?? []) as Role[]))
      .catch(() => live && setRoles([]))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, []);

  const byKey = useMemo(() => rolesByKey(roles), [roles]);
  return { roles, byKey, loading };
}
