"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Skeleton } from "@mantine/core";
import Image from "next/image";
import { IconArrowDownLeft } from "@tabler/icons-react";

import type { TransactionType } from "@/lib/hooks/transactions";
import { Tone } from "@/lib/data/transactions/status";
import { money, toRow } from "@/lib/data/transactions/transactionRow";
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

/** Section 7: the latest transactions, newest first. */
export function RecentTransactions({
  transactions,
  loading,
  limit = 5,
}: {
  transactions: TransactionType[];
  loading: boolean;
  limit?: number;
}) {
  const rows = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
        .slice(0, limit)
        .map(toRow),
    [transactions, limit],
  );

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
            {loading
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
                  const debit = r.raw.type !== "CREDIT";
                  return (
                    <tr key={r.id}>
                      <td>
                        <span className={styles.stack}>
                          {r.name}
                          {r.account && <span>{r.account}</span>}
                        </span>
                      </td>
                      <td>
                        <span className={styles.stack}>
                          {r.date}
                          <span>{r.time}</span>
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
                      <td>{r.from ? money(r.from.amount, r.from.currency) : "—"}</td>
                      <td>
                        <span className={styles.status} style={TONES[r.status.tone]}>
                          {/* Figma calls a completed payment "Successful" */}
                          {r.status.key === "COMPLETED" ? "Successful" : r.status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {!loading && !rows.length && <EmptyState size="sm" className={styles.trxEmpty} />}
      </div>
    </section>
  );
}
