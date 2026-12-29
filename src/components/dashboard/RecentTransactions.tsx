"use client";
import Link from "next/link";
import dayjs from "dayjs";
import { Skeleton } from "@mantine/core";
import Image from "next/image";
import { IconArrowDownLeft } from "@tabler/icons-react";

import { Tone } from "@/lib/data/transactions/status";
import { fetchDashboardTransactions } from "@/lib/api/dashboard";
import { useDashboardData } from "@/lib/hooks/dashboard";
import { TRANSACTION_STATUS, moneyText } from "@/lib/data/dashboard/format";
import arrowUpRight from "@/assets/icons/dashboard/arrow-up-right.svg";
import { EmptyState } from "./EmptyState";
import styles from "./styles/styles.module.scss";

const TONES: Record<Tone, { background: string; color: string }> = {
  accent: { background: "#FBFEE6", color: "#97AD05" },
  warning: { background: "#FFF9E6", color: "#B26205" },
  info: { background: "#EFF8FF", color: "#0A69FA" },
  success: { background: "#E8FAF0", color: "#12B76A" }, // Figma "Successful"
  danger: { background: "#FEF3F2", color: "#D92D20" },
  neutral: { background: "#F2F4F7", color: "#667085" },
  purple: { background: "#F4F3FF", color: "#6938EF" },
};

const HEADERS = ["Beneficiary", "Date", "Type", "Amount", "Status"];
// the dashboard shows the latest 5; "See all" opens the full list
const RECENT_LIMIT = 5;

/**
 * Section 7 (GET /dashboard/transactions): the latest transactions across
 * every currency, Send Money transfers included, newest first.
 */
export function RecentTransactions() {
  const { data, error, loading } = useDashboardData("transactions", () =>
    fetchDashboardTransactions({ limit: RECENT_LIMIT }),
  );
  const rows = (data ?? []).slice(0, RECENT_LIMIT);

  return (
    <section className={styles.trxCard}>
      <div className={styles.trxHead}>
        <h3>Transactions</h3>
        <Link href="/transactions" className={styles.seeAll}>
          See all
        </Link>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.trxTable}>
          <thead>
            <tr>
              {HEADERS.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!data && loading
              ? Array.from({ length: 3 }, (_, i) => (
                  <tr key={i}>
                    {HEADERS.map((h) => (
                      <td key={h}>
                        <Skeleton height={14} />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((r) => {
                  const debit = r.type === "DEBIT";
                  // the other side: the beneficiary on a debit, the sender on a credit
                  const other = r.counterparty;
                  const at = dayjs(r.createdAt); // UTC from the API, shown in the user's time zone
                  const status = TRANSACTION_STATUS[r.status] ?? {
                    label: r.rawStatus || r.status,
                    tone: "neutral" as Tone,
                  };
                  return (
                    <tr key={r.id}>
                      <td>
                        <span className={styles.stack}>
                          {other?.name || "—"}
                          {other?.account && <span>{other.account}</span>}
                        </span>
                      </td>
                      <td>
                        <span className={styles.stack}>
                          {at.isValid() ? at.format("DD-MM-YYYY") : "—"}
                          {at.isValid() && <span>{at.format("h:mmA")}</span>}
                        </span>
                      </td>
                      <td>
                        <span className={styles.trxType}>
                          {debit ? (
                            <Image src={arrowUpRight} alt="" width={20} height={20} />
                          ) : (
                            <IconArrowDownLeft size={20} stroke={2} color="#12B76A" />
                          )}
                          {debit ? "Debit" : "Credit"}
                        </span>
                      </td>
                      <td>{moneyText(r.amount, r.currency)}</td>
                      <td>
                        <span className={styles.status} style={TONES[status.tone]}>
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {data && !rows.length && <EmptyState size="sm" className={styles.trxEmpty} />}
        {!data && error && (
          <p className={styles.empty} role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
