"use client";
import { useMemo } from "react";

import { useUserAllTransactions } from "@/lib/hooks/transactions";
import { useHasPermission } from "@/lib/hooks/checkPermission";
import { isPending } from "@/lib/data/dashboard";
import { PendingBanner, QuickLinks, WhatsNew } from "@/components/dashboard/Sections";
import { SendMoneyCalculator } from "@/components/dashboard/SendMoneyCalculator";
import { TodaysRates } from "@/components/dashboard/TodaysRates";
import { ExpenseBreakdown, TransactionVolume, VolumeBreakdown } from "@/components/dashboard/Charts";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import styles from "@/components/dashboard/styles/styles.module.scss";

// Figma: Dashboard (16119:159267). The page title is hidden in the design, so the
// content starts with the banner; debit requests are made from Debit Requests.
export default function Home() {
  // every currency's transactions: the charts, breakdowns, table and pending banner
  const { transactions, loading } = useUserAllTransactions({ limit: 1000 });

  const isInitiator = useHasPermission("INITIATOR");
  const canSendMoney = useHasPermission("Transaction Initiation") || isInitiator;

  const pendingCount = useMemo(() => transactions.filter(isPending).length, [transactions]);

  return (
    <main className={styles.page}>
      <PendingBanner count={pendingCount} />
      <QuickLinks />

      <div className={styles.row}>
        <SendMoneyCalculator canSend={canSendMoney} />
        <WhatsNew />
      </div>

      <div className={styles.row}>
        <TodaysRates />
        <ExpenseBreakdown transactions={transactions} loading={loading} />
      </div>

      <TransactionVolume transactions={transactions} loading={loading} />
      <VolumeBreakdown transactions={transactions} loading={loading} />
      <RecentTransactions transactions={transactions} loading={loading} />
    </main>
  );
}
