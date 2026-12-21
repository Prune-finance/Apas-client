import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import axios from "axios";
import AcceptInvitationForm from "./form";
import logo from "@/assets/icons/team/logo.svg";
import orgAvatar from "@/assets/icons/team/org-avatar.svg";
import styles from "@/components/team/styles/accept.module.scss";

export const metadata: Metadata = { title: "Accept invitation | Prune" };

type Invite = {
  email: string;
  company?: string;
  inviter?: string;
  role?: string;
  expiresAt?: string;
};

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);

/** GET /auth/validate-token/:token: who the invite is for (and more, when the backend sends it). */
async function readInvite(token: string): Promise<Invite | null> {
  if (!token) return null;
  try {
    const { data } = await axios.get(
      `${process.env.NEXT_PUBLIC_SERVER_URL}/auth/validate-token/${encodeURIComponent(token)}`,
    );
    const d = data?.data ?? {};
    const email = text(d.email);
    if (!email) return null;
    const inviterName = [text(d.invitedBy?.firstName), text(d.invitedBy?.lastName)].filter(Boolean).join(" ");
    return {
      email,
      company: text(d.company?.name) ?? text(d.companyName),
      inviter: text(d.inviterName) ?? (inviterName || undefined),
      role: text(d.role?.title) ?? text(d.roles?.[0]?.title) ?? text(d.role),
      expiresAt: text(d.expiresAt) ?? text(d.inviteExpiresAt),
    };
  } catch {
    return null;
  }
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/**
 * Accept invitation (Figma 16422:250887): a teammate sets their password and
 * joins. The invite email links here with ?token=…
 */
export default async function AcceptInvitation({ searchParams }: { searchParams: { token?: string | string[] } }) {
  const token = typeof searchParams.token === "string" ? searchParams.token : "";
  const invite = await readInvite(token);

  const company = invite?.company ?? "your team";
  const expires = invite?.expiresAt ? new Date(invite.expiresAt) : null;
  const expiresText =
    expires && !Number.isNaN(expires.getTime())
      ? expires.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      : null;

  return (
    <main className={styles.page}>
      <div className={styles.top}>
        <Link href="/auth/login" aria-label="Prune">
          <Image src={logo} alt="Prune" width={107} height={30} priority />
        </Link>
        <a href="https://prunepayments.com/contact-us" target="_blank" rel="noreferrer">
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
                    {invite.role ? ` as ${/^[aeiou]/i.test(invite.role) ? "an" : "a"} ${invite.role}` : ""}.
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
                <h1>This invite can&apos;t be used</h1>
                <p>It may have expired or already been accepted. Ask the person who invited you to send a new one.</p>
              </div>
              <div className={styles.foot}>
                <p>
                  Already joined? <Link href="/auth/login">Sign in</Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
