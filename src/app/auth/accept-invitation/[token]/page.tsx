import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import AcceptInvitationForm from "../form";
import logo from "@/assets/icons/team/logo.svg";
import orgAvatar from "@/assets/icons/team/org-avatar.svg";
import styles from "@/components/team/styles/accept.module.scss";

export const metadata: Metadata = { title: "Accept invitation | Prune" };
// the token check must run on every visit, never from a cached page
export const dynamic = "force-dynamic";

type Invite = {
  email: string;
  company?: string;
  inviter?: string;
  role?: string;
  expiresAt?: string;
};

/** valid: show the form. used/expired/invalid: say why it can't be used. failed: we couldn't check. */
type Check =
  | { state: "valid"; invite: Invite }
  | { state: "used" | "expired" | "invalid" | "failed"; message?: string };

const text = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

/** GET /v1/auth/validate-token/:token → { data: { status: "VALID", email } } */
async function checkInvite(token: string): Promise<Check> {
  if (!token) return { state: "invalid" };
  try {
    const { data } = await axios.get(
      `${process.env.NEXT_PUBLIC_SERVER_URL}/auth/validate-token/${encodeURIComponent(token)}`,
      { timeout: 15000 },
    );
    const d = data?.data ?? {};
    const status = String(d.status ?? "").toUpperCase();
    const email = text(d.email);
    if (status === "VALID" && email) {
      const inviterName = [
        text(d.invitedBy?.firstName),
        text(d.invitedBy?.lastName),
      ]
        .filter(Boolean)
        .join(" ");
      return {
        state: "valid",
        invite: {
          email,
          company: text(d.company?.name) ?? text(d.companyName),
          inviter: text(d.inviterName) ?? (inviterName || undefined),
          role: text(d.role?.title) ?? text(d.role?.name) ?? text(d.role),
          expiresAt: text(d.expiresAt) ?? text(d.inviteExpiresAt),
        },
      };
    }
    if (/USED|ACCEPTED|REGISTERED/.test(status)) return { state: "used" };
    if (/EXPIRED/.test(status)) return { state: "expired" };
    return { state: "invalid", message: text(data?.message) };
  } catch (err) {
    const code = axios.isAxiosError(err) ? err.response?.status : undefined;
    // a 4xx means the backend looked at the token and turned it down
    if (code && code >= 400 && code < 500) {
      const message = axios.isAxiosError(err)
        ? text(err.response?.data?.message)
        : undefined;
      return {
        state: /expire/i.test(message ?? "") ? "expired" : "invalid",
        message,
      };
    }
    return { state: "failed" };
  }
}

const UNUSABLE: Record<
  Exclude<Check["state"], "valid">,
  { title: string; body: string }
> = {
  used: {
    title: "You've already joined",
    body: "This invite has already been accepted. Sign in with the email it was sent to.",
  },
  expired: {
    title: "This invite has expired",
    body: "Ask the person who invited you to send a new one.",
  },
  invalid: {
    title: "This invite can't be used",
    body: "It may have expired or already been accepted. Ask the person who invited you to send a new one.",
  },
  failed: {
    title: "We couldn't check your invite",
    body: "Something went wrong on our side. Refresh the page to try again.",
  },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/**
 * Accept invitation (Figma 16422:250887): a teammate sets their password,
 * joins, then sets up two-factor sign-in. The invite email links to
 * /auth/accept-invitation/<token>; the token is checked before the form shows.
 */
export default async function AcceptInvitation({
  params,
}: {
  params: { token?: string };
}) {
  let token = "";
  try {
    token = decodeURIComponent(params.token ?? "").trim();
  } catch {
    token = "";
  }
  const check = await checkInvite(token);
  const invite = check.state === "valid" ? check.invite : null;
  const unusable = check.state === "valid" ? null : UNUSABLE[check.state];

  const company = invite?.company ?? "your team";
  const expires = invite?.expiresAt ? new Date(invite.expiresAt) : null;
  const expiresText =
    expires && !Number.isNaN(expires.getTime())
      ? expires.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <Link href="/auth/login" aria-label="Prune">
          <Image src={logo} alt="Prune" width={107} height={30} priority />
        </Link>
        <a
          href="https://prunepayments.com/contact-us"
          target="_blank"
          rel="noreferrer"
        >
          Need help?
        </a>
      </div>

      <div className={styles.content}>
        <div className={styles.card}>
          <div className={styles.avatar} aria-hidden>
            <Image src={orgAvatar} alt="" width={80} height={80} />
            <span>{invite?.company ? initials(invite.company) : "P"}</span>
          </div>

          {invite ? (
            <>
              <div className={styles.heading}>
                <h1>Join {company} on Prune</h1>
                {(invite.inviter || invite.role) && (
                  <p>
                    {invite.inviter ?? "You were"}
                    {invite.inviter ? " invited you" : " invited"}
                    {invite.role
                      ? ` as ${/^[aeiou]/i.test(invite.role) ? "an" : "a"} ${invite.role}`
                      : ""}
                    .
                  </p>
                )}
              </div>

              <AcceptInvitationForm email={invite.email} token={token} />

              <div className={styles.foot}>
                {expiresText && <p>This invite expires on {expiresText}.</p>}
                <p>Not expecting it? You can ignore this email.</p>
              </div>
            </>
          ) : (
            <>
              <div className={styles.heading}>
                <h1>{unusable?.title}</h1>
                <p>{unusable?.body}</p>
              </div>
              <div className={styles.foot}>
                <p>
                  {check.state === "used" ? "Ready?" : "Already joined?"}{" "}
                  <Link href="/auth/login">Sign in</Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
