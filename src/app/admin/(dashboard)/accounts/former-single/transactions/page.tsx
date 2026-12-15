"use client";

import { ThemeIcon } from "@mantine/core";
import { Button, TextInput } from "@mantine/core";
import { UnstyledButton, Text, Pagination } from "@mantine/core";

import { Flex } from "@mantine/core";

import Breadcrumbs from "@/ui/components/Breadcrumbs";
import styles from "@/components/admin/accounts/styles/former-single/transactions/styles.module.scss";
import { IconArrowLeft, IconSearch, IconListTree } from "@tabler/icons-react";

import { useParams, useRouter } from "next/navigation";
import { useTransactions } from "@/lib/hooks/transactions";
import FormerAccountTransactionsTable from "@/components/admin/accounts/tables/FormerAccountTransactionsTable";

export default function AccountTrx() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { loading, transactions } = useTransactions(params.id);
  const searchIcon = <IconSearch style={{ width: 20, height: 20 }} />;

  return (
    <main className={styles.main}>
      <Breadcrumbs
        items={[
          { title: "Dashboard", href: "/admin/dashboard" },
          { title: "Accounts", href: "/admin/accounts" },
        ]}
      />

      <div className={styles.table__container}>
        <div className={styles.container__header}>
          <Flex gap={10} align="center">
            <UnstyledButton onClick={() => router.back()}>
              <ThemeIcon color="rgba(212, 243, 7)" radius="lg">
                <IconArrowLeft
                  color="#1D2939"
                  style={{ width: "70%", height: "70%" }}
                />
              </ThemeIcon>
            </UnstyledButton>

            <Text fz={18} fw={600}>
              All Transactions
            </Text>
          </Flex>
        </div>

        <div className={styles.container__search__filter}>
          <TextInput
            placeholder="Search here..."
            leftSectionPointerEvents="none"
            leftSection={searchIcon}
            classNames={{ wrapper: styles.search, input: styles.input__search }}
          />

          <Button
            className={styles.filter__cta}
            rightSection={<IconListTree size={14} />}
          >
            <Text fz={12} fw={500}>
              Filter
            </Text>
          </Button>
        </div>

        <FormerAccountTransactionsTable transactions={transactions} loading={loading} />

        <div className={styles.pagination__container}>
          <Text fz={14}>Rows: {transactions.length}</Text>
          <Pagination
            autoContrast
            color="#fff"
            total={1}
            classNames={{ control: styles.control, root: styles.pagination }}
          />
        </div>
      </div>
    </main>
  );
}
