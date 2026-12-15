"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Flex, Group, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";

import { useUserAllTransactions } from "@/lib/hooks/transactions";
import { useHasPermission } from "@/lib/hooks/checkPermission";
import { isPending } from "@/lib/data/dashboard";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import DebitRequestModal from "@/components/debit-requests/new/modal";
import { PendingBanner, QuickLinks, WhatsNew } from "@/components/dashboard/Sections";
import { SendMoneyCalculator } from "@/components/dashboard/SendMoneyCalculator";
import { TodaysRates } from "@/components/dashboard/TodaysRates";
import { ExpenseBreakdown, TransactionVolume, VolumeBreakdown } from "@/components/dashboard/Charts";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import homeStyles from "@/ui/styles/user/home.module.scss";
import styles from "@/components/dashboard/styles/styles.module.scss";

export default function Home() {
  const router = useRouter();
  // every currency's transactions: the charts, breakdowns, table and pending banner
  const { transactions, loading } = useUserAllTransactions({ limit: 1000 });

  const isInitiator = useHasPermission("INITIATOR");
  const canSendMoney = useHasPermission("Transaction Initiation") || isInitiator;

  const [opened, { open, close }] = useDisclosure(false);

  const pendingCount = useMemo(() => transactions.filter(isPending).length, [transactions]);

  return (
    <main className={homeStyles.main}>
      <Flex justify="space-between" align="center" className={homeStyles.main__header}>
        <Flex direction="column">
          <Text fz={24} className={homeStyles.main__header__text}>
            Welcome
          </Text>
          <Text fz={14} className={homeStyles.main__header__subtext}>
            {`Here's an overview of your financial activities`}
          </Text>
        </Flex>
        <Group>
          <SecondaryBtn text="Debit Request" fw={600} action={open} />
          {canSendMoney && (
            <PrimaryBtn text="Send Money" fw={600} action={() => router.push("/send-money")} />
          )}
        </Group>
      </Flex>

      <div className={styles.page} style={{ marginTop: 24 }}>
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
      </div>

      <Modal size="xl" opened={opened} onClose={close} centered withCloseButton={false}>
        <DebitRequestModal close={close} />
      </Modal>
    </main>
  );
}
