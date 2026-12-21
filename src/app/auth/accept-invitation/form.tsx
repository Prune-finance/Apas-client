"use client";

import { useState } from "react";
import Image from "next/image";
import Cookies from "js-cookie";
import axios from "axios";
import { Loader, VisuallyHidden } from "@mantine/core";
import { IconEyeOff } from "@tabler/icons-react";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import eyeIcon from "@/assets/icons/team/eye.svg";
import checkCircle from "@/assets/icons/team/check-circle.svg";
import styles from "@/components/team/styles/accept.module.scss";

const CHECKS = [
  { label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { label: "A number", test: (p: string) => /\d/.test(p) },
  { label: "A symbol", test: (p: string) => /[^A-Za-z0-9\s]/.test(p) },
];

/**
 * Full name, the invited email (fixed) and a password. Joining goes through
 * /api/auth/register with the email, password and invite token, as the old invite page did.
 */
export default function AcceptInvitationForm({ email, token }: { email: string; token: string }) {
  const { handleSuccess } = useNotification();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const met = CHECKS.map((c) => c.test(password));
  const ready = name.trim().length > 1 && met.every(Boolean) && !sending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSending(true);
    setError(null);
    try {
      // the register endpoint takes no name yet, so the name isn't sent
      const { data } = await axios.post("/api/auth/register", { email, password, token });
      const session = data?.meta?.token;
      if (!session) throw new Error("We couldn't sign you in. Try signing in with your new password.");
      Cookies.set("auth", session);
      handleSuccess("You're in", "Welcome to Prune");
      window.location.replace("/");
    } catch (err) {
      setError(parseError(err) || (err instanceof Error ? err.message : "Something went wrong. Try again."));
      setSending(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <div className={styles.fields}>
        <div className={styles.field}>
          <input
            id="invite-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder=" "
            required
          />
          <label htmlFor="invite-name">
            Full name (<b>As it appears on your ID</b>)
          </label>
        </div>

        <div className={styles.field} data-disabled>
          <input id="invite-email" value={email} disabled aria-label="Email" />
        </div>

        <div>
          <div className={styles.field} data-has-icon>
            <input
              id="invite-password"
              type={show ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              placeholder=" "
              required
              aria-describedby="invite-password-checks"
            />
            <label htmlFor="invite-password">Password</label>
            <button
              type="button"
              className={styles.eye}
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <IconEyeOff size={20} stroke={1.5} color="#667085" /> : <Image src={eyeIcon} alt="" width={24} height={24} />}
            </button>
          </div>
          <ul id="invite-password-checks" className={styles.checks}>
            {CHECKS.map((c, i) => (
              <li key={c.label} data-met={met[i] || undefined}>
                <Image src={checkCircle} alt="" width={16} height={16} />
                {c.label}
                <VisuallyHidden>{met[i] ? " (done)" : " (not yet)"}</VisuallyHidden>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button type="submit" className={styles.submit} disabled={!ready}>
        {sending && <Loader size={16} color="#344054" />}
        Accept and join
      </button>
    </form>
  );
}
