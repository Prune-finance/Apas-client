"use client";

import Image from "next/image";
import { VisuallyHidden } from "@mantine/core";

import styles from "@/components/settings/styles/account.module.scss";
import fileIcon from "@/assets/icons/settings/file.svg";
import { Section } from "@/components/settings/account/parts";
import { money } from "@/components/beneficiaries/tables/BeneficiaryPaymentsTable";
import { PrimaryBtn } from "@/ui/components/Buttons";
import useNotification from "@/lib/hooks/notification";
import User from "@/lib/store/user";
import { SAMPLE_LIMITS, SAMPLE_LIMITS_SUMMARY } from "@/lib/data/settings/sample";

const pct = (used: number, of: number) => (of > 0 ? Math.min(100, Math.max(0, (used / of) * 100)) : 0);

function Usage({
  label,
  used,
  limit,
  resets,
  currency,
}: {
  label: string;
  used: number;
  limit: number;
  resets: string;
  currency: string;
}) {
  const left = Math.max(0, limit - used);
  return (
    <div className={styles.usage}>
      <div className={styles.amountRow}>
        <span>{label}</span>
        <strong>
          {money(String(used), currency)} of {money(String(limit), currency)}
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
        {money(String(left), currency)} left. {resets}
      </p>
    </div>
  );
}

/**
 * Settings → Limits (Figma 16473:191011): what the tier allows, how much is
 * used, and what the next tier needs. SAMPLE DATA until the limits endpoint lands.
 */
export default function Limits() {
  const { user } = User();
  const { handleInfo } = useNotification();
  const limits = SAMPLE_LIMITS_SUMMARY;
  const tier = user?.tier?.name || "Tier 1";
  const cur = limits.currency;
  // /auth/me privileges: only users who may upgrade the tier see the button
  const canUpgrade = !!user?.privileges?.includes("account.upgrade-tier");

  const nextYear = new Date().getFullYear() + 1;

  return (
    <div className={styles.panel}>
      {SAMPLE_LIMITS && (
        <p className={styles.sampleNote}>Sample data: your limits will load here once the endpoint is connected.</p>
      )}

      <Section title="Your limits" description="How much you can send right now.">
        <div className={styles.limitsCard}>
          <div className={styles.limitsHead}>
            <div className={styles.tierLine}>
              <span className={styles.tier}>🥇{tier}</span>
              Business verified
            </div>
            <div className={styles.amountRow}>
              <span>Per transfer</span>
              <strong>{money(String(limits.current.perTransfer), cur)}</strong>
            </div>
          </div>
          <div className={styles.limitsBody}>
            <Usage
              label="Today"
              used={limits.usedToday}
              limit={limits.current.perDay}
              resets="Resets at midnight, Lagos time."
              currency={cur}
            />
            <hr />
            <Usage
              label="This month"
              used={limits.usedThisMonth}
              limit={limits.current.perMonth}
              resets={`Resets on Jan 1${new Date().getMonth() === 11 ? `, ${nextYear}` : ""}`}
              currency={cur}
            />
          </div>
        </div>
      </Section>

      {limits.next && limits.nextTierName && (
        <Section title={`Upgrade to ${limits.nextTierName}`} description="For bigger or more frequent payments.">
          <div className={styles.card}>
            <table className={styles.compare}>
              <thead>
                <tr>
                  <th>
                    <VisuallyHidden>Limit</VisuallyHidden>
                  </th>
                  <th>{tier}</th>
                  <th>{limits.nextTierName}</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Per transfer", "perTransfer"],
                    ["Per day", "perDay"],
                    ["Per month", "perMonth"],
                  ] as const
                ).map(([label, key]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    <td>{money(String(limits.current[key]), cur)}</td>
                    <td>{money(String(limits.next![key]), cur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className={styles.askFor}>
              <h3>What we&apos;ll ask for</h3>
              <ul>
                {limits.requirements.map((r) => (
                  <li key={r}>
                    <Image src={fileIcon} alt="" width={24} height={24} />
                    {r}
                  </li>
                ))}
              </ul>
            </div>

            {canUpgrade && (
              <PrimaryBtn
                text="Upgrade"
                size="xs"
                h={30}
                px={16}
                fz={14}
                fw={500}
                c="var(--prune-text-gray-700)"
                style={{ alignSelf: "flex-start" }}
                action={() => handleInfo("Coming soon", "Upgrading will work once the upgrade endpoint is connected.")}
              />
            )}
          </div>
        </Section>
      )}
    </div>
  );
}
