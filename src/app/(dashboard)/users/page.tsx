import { redirect } from "next/navigation";

/**
 * Team members and roles are one page now: Roles and permissions.
 * Old links (?tab=roles, ?invite=1) carry over.
 */
export default function UsersPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const params = new URLSearchParams();
  if (searchParams.tab === "roles") params.set("tab", "roles");
  if (searchParams.invite === "1") params.set("invite", "1");
  redirect(params.size ? `/roles?${params}` : "/roles");
}
