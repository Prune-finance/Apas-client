"use client";
import { useMemo, useState } from "react";

import { useUserAllTransactions } from "@/lib/hooks/transactions";
import { useHasPermission } from "@/lib/hooks/checkPermission";
import { isPending } from "@/lib/data/dashboard";
import { PendingBanner, QuickLinks, WhatsNew } from "@/components/dashboard/Sections";
import { SendMoneyCalculator } from "@/components/dashboard/SendMoneyCalculator";
import { TodaysRates } from "@/components/dashboard/TodaysRates";
import { ExpenseBreakdown, TransactionVolume, VolumeBreakdown } from "@/components/dashboard/Charts";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { DashboardWidget, WidgetGrid } from "@/components/dashboard/WidgetGrid";
import styles from "@/components/dashboard/styles/styles.module.scss";

// Figma: Dashboard (16119:159267). The page title is hidden in the design, so the
// content starts with the banner; debit requests are made from Debit Requests.
export default function Home() {
  // every currency's transactions: the charts, breakdowns, table and pending banner
  const { transactions, loading } = useUserAllTransactions({ limit: 1000 });

  const isInitiator = useHasPermission("INITIATOR");
  const canSendMoney = useHasPermission("Transaction Initiation") || isInitiator;

  const pendingCount = useMemo(() => transactions.filter(isPending).length, [transactions]);

  // Every section is a widget: drag it by its handle anywhere on the grid, resize
  // or hide it. "Customise dashboard" shows every handle and the hidden widgets.
  const [arranging, setArranging] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const toggleArranging = () => setArranging((a) => !a);
  // the "Customise dashboard" button (text and icon) is hidden for now; widgets
  // still move, resize and hide from the handle that shows on hover
  const SHOW_CUSTOMISE_BUTTON = false;

  // the default layout; the pending banner stays pinned on top
  const sections: DashboardWidget[] = [
    // not hideable: it has the "Customise dashboard" button
    { id: "quick-links", label: "Quick Links", size: "full", hideable: false, node: <QuickLinks onCustomise={SHOW_CUSTOMISE_BUTTON ? toggleArranging : undefined} customising={arranging} /> },
    { id: "send-money", label: "Send money", size: "half", node: <SendMoneyCalculator canSend={canSendMoney} /> },
    { id: "whats-new", label: "What's New", size: "half", node: <WhatsNew /> },
    { id: "rates", label: "Today's rates", size: "half", node: <TodaysRates /> },
    { id: "expenses", label: "Expense breakdown", size: "half", node: <ExpenseBreakdown transactions={transactions} loading={loading} /> },
    { id: "volume", label: "Transaction volume", size: "full", node: <TransactionVolume transactions={transactions} loading={loading} /> },
    { id: "volume-breakdown", label: "Volume breakdown", size: "full", node: <VolumeBreakdown transactions={transactions} loading={loading} /> },
    { id: "recent", label: "Recent transactions", size: "full", node: <RecentTransactions transactions={transactions} loading={loading} /> },
  ];

  return (
    <main className={styles.page}>
      <PendingBanner count={pendingCount} />

      {arranging && (
        <div className={styles.arrangeBar} role="status">
          <p>Drag a widget by its handle to move it anywhere. Use ↔ / ½ to resize it and × to hide it.</p>
          <div className={styles.arrangeActions}>
            <button type="button" className={styles.arrangeReset} onClick={() => setResetKey((k) => k + 1)}>
              Reset to default
            </button>
            <button type="button" className={styles.arrangeDone} onClick={() => setArranging(false)}>
              Done
            </button>
          </div>
        </div>
      )}

      <WidgetGrid widgets={sections} customising={arranging} resetKey={resetKey} />
    </main>
  );
}
