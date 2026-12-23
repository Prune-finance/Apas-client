"use client";

import { Skeleton } from "@mantine/core";
import { useCallback, useEffect, useState } from "react";

import styles from "@/components/settings/styles/account.module.scss";
import { Section } from "@/components/settings/account/parts";
import { money } from "@/components/beneficiaries/tables/BeneficiaryPaymentsTable";
import { SecondaryBtn } from "@/ui/components/Buttons";
import { apiErrorMessage } from "@/lib/api/errors";
import { fetchLimits } from "@/lib/api/settings";
import { LimitsSettings, LimitWindow } from "@/lib/data/settings/types";

const num = (v: string | number | null | undefined) => {
  const n = typeof v === "number" ? v : parseFloat(v ?? "");
  return Number.isFinite(n) ? n : 0;
};

const pct = (used: number, of: number) => (of > 0 ? Math.min(100, Math.max(0, (used / of) * 100)) : 0);

/** "Lagos" from "Africa/Lagos", "New York" from "America/New_York". */
const city = (zone: string) => zone.split("/").pop()?.replace(/_/g, " ") ?? zone;

/** The reset moment as seen in the business's timezone (falls back to the browser's). */
function inZone(iso: string, zone: string | null) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = (o: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat("en-GB", { ...o, timeZone: zone ?? undefined }).format(d);
    } catch {
      return new Intl.DateTimeFormat("en-GB", o).format(d);
    }
  };
  return {
    time: fmt({ hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase(),
    midnight: fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) === "00:00",
    date: fmt({ day: "numeric", month: "short" }),
    year: fmt({ year: "numeric" }),
  };
}

/** "Resets at midnight, Lagos time." / "Resets on 1 Jan 2027." */
function resetText(w: LimitWindow, zone: string | null, kind: "day" | "month") {
  const at = w.resetsAt ? inZone(w.resetsAt, zone) : null;
  if (!at) return "";
  if (kind === "day") return `Resets at ${at.midnight ? "midnight" : at.time}${zone ? `, ${city(zone)} time` : ""}.`;
  const thisYear = String(new Date().getFullYear());
  return `Resets on ${at.date}${at.year !== thisYear ? ` ${at.year}` : ""}.`;
}

function Usage({ label, window: w, resets, currency }: { label: string; window: LimitWindow; resets: string; currency: string }) {
  const used = num(w.used);
  const limit = num(w.limit);
  return (
    <div className={styles.usage}>
      <div className={styles.amountRow}>
        <span>{label}</span>
        <strong>
          {money(w.used, currency)} of {money(w.limit, currency)}
        </strong>
      </div>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label={`${label}: used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct(used, limit))}
      >
        <span style={{ width: `${pct(used, limit)}%` }} />
      </div>
      <p>
        {money(w.left, currency)} left. {resets}
      </p>
    </div>
  );
}

/**
 * Settings → Limits (Figma 16473:191011): GET /v2/settings/limits — the tier,
 * the per-transfer limit and how much is used today and this month.
 * The design's "Upgrade to Tier 2" part waits for an endpoint with the next
 * tier's limits and what it asks for.
 */
export default function Limits() {
  const [limits, setLimits] = useState<LimitsSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    fetchLimits()
      .then(setLimits)
      .catch((err) => setError(apiErrorMessage(err, "We couldn't load your limits")));
  }, []);

  useEffect(load, [load]);

  let body: React.ReactNode;
  if (error) {
    body = (
      <div className={styles.card} role="alert">
        <p className={styles.hint}>{error}</p>
        <SecondaryBtn text="Try again" action={load} size="sm" style={{ alignSelf: "flex-start" }} />
      </div>
    );
  } else if (!limits) {
    body = (
      <div className={styles.card} aria-busy>
        <Skeleton height={14} width={160} />
        <Skeleton height={14} />
        <Skeleton height={40} />
        <Skeleton height={40} />
      </div>
    );
  } else {
    const cur = limits.currency;
    const zone = limits.timezone;
    body = (
      <div className={styles.limitsCard}>
        <div className={styles.limitsHead}>
          <div className={styles.tierLine}>
            {limits.tier?.name && <span className={styles.tier}>🥇{limits.tier.name}</span>}
            {limits.verified ? "Business verified" : "Verification in progress"}
          </div>
          <div className={styles.amountRow}>
            <span>Per transfer</span>
            <strong>{money(limits.perTransfer, cur)}</strong>
          </div>
        </div>
        <div className={styles.limitsBody}>
          <Usage label="Today" window={limits.today} resets={resetText(limits.today, zone, "day")} currency={cur} />
          <hr />
          <Usage label="This month" window={limits.month} resets={resetText(limits.month, zone, "month")} currency={cur} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <Section title="Your limits" description="How much you can send right now.">
        {body}
      </Section>
    </div>
  );
}
