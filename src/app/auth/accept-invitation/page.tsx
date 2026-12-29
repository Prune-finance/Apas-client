import { redirect } from "next/navigation";
import InvitePage from "./[token]/page";

export { metadata } from "./[token]/page";

/**
 * Invite links carry the token in the path (/auth/accept-invitation/<token>).
 * An older link with ?token=… is sent there; with no token, the page shows
 * that the invite can't be used.
 */
export default function AcceptInvitationLegacy({
  searchParams,
}: {
  searchParams: { token?: string | string[] };
}) {
  const token =
    typeof searchParams.token === "string" ? searchParams.token.trim() : "";
  if (token) redirect(`/auth/accept-invitation/${encodeURIComponent(token)}`);
  return <InvitePage params={{ token: "" }} />;
}
