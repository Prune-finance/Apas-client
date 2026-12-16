"use client";
import dayjs from "dayjs";

import { Box, Divider, Drawer, Paper } from "@mantine/core";
import { Button, TextInput } from "@mantine/core";
import { Text, Pagination } from "@mantine/core";

import { Flex } from "@mantine/core";

import Breadcrumbs from "@/ui/components/Breadcrumbs";
import styles from "@/components/accounts/styles/id/transactions/styles.module.scss";
import {
  IconArrowUpRight,
  IconSearch,
  IconListTree,
  IconPointFilled,
  IconX,
} from "@tabler/icons-react";

import { formatNumber } from "@/lib/utils";

import { useParams, useRouter } from "next/navigation";
import { TransactionType, useUserTransactions } from "@/lib/hooks/transactions";
import { useDisclosure } from "@mantine/hooks";
import { useState } from "react";

import { useSingleUserAccount } from "@/lib/hooks/accounts";
import AccountTransactionsTable from "@/components/accounts/tables/AccountTransactionsTable";

export default function AccountTrx() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { loading, transactions } = useUserTransactions(params.id);
  const { account, loading: loadingAcct } = useSingleUserAccount(params.id);
  const [selectedRequest, setSelectedRequest] =
    useState<TransactionType | null>(null);
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] =
    useDisclosure(false);

  const searchIcon = <IconSearch style={{ width: 20, height: 20 }} />;

  return (
    <main className={styles.main}>
      <Breadcrumbs
        items={[
          { title: "Accounts", href: "/accounts" },
          {
            title: account?.accountName || "",
            href: `/accounts/${params.id}`,
            loading: loadingAcct,
          },
          {
            title: "Transactions",
            href: `/accounts/${params.id}/transactions`,
          },
        ]}
      />

      <Paper className={styles.table__container}>
        <div className={styles.container__header}>
          <Flex gap={10} align="center">
            <Text fz={18} fw={600}>
              Transactions
            </Text>
          </Flex>
        </div>

        <Flex className={styles.overview__container} direction="column">
          <Flex className={styles.container__header}>
            <Text fz={16} c="#1A1B20">
              Overview
            </Text>
          </Flex>

          <Flex className={styles.container__body} gap={30}>
            <Flex flex={1} direction="column" gap={10}>
              <Flex gap={10} align="center">
                <Text className={styles.body__text__header}>Total Balance</Text>
              </Flex>

              <Text className={styles.body__text} fz={24} fw={600}>
                {formatNumber(
                  transactions.reduce((prv, curr) => prv + curr.amount, 0) || 0,
                  true,
                  "EUR"
                )}
              </Text>
            </Flex>

            <Flex flex={1} direction="column" gap={10}>
              <Flex gap={10} align="center">
                <Text className={styles.body__text__header}>Money In</Text>
              </Flex>

              <Text className={styles.body__text} fz={24} fw={600}>
                {formatNumber(0, true, "EUR")}
              </Text>
            </Flex>

            <Flex flex={1} direction="column" gap={10}>
              <Flex gap={10} align="center">
                <Text className={styles.body__text__header}>Money Out</Text>
              </Flex>

              <Text className={styles.body__text} fz={24} fw={600}>
                {formatNumber(
                  transactions.reduce((prv, curr) => prv + curr.amount, 0) || 0,
                  true,
                  "EUR"
                )}
              </Text>
            </Flex>

            <Flex flex={1} direction="column" gap={10}>
              <Flex gap={10} align="center">
                <Text className={styles.body__text__header}>
                  Total Transactions
                </Text>
              </Flex>

              <Text className={styles.body__text} fz={24} fw={600}>
                {transactions.length}
              </Text>
            </Flex>
          </Flex>
        </Flex>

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
<AccountTransactionsTable transactions={transactions} loading={loading} setSelectedRequest={setSelectedRequest} openDrawer={openDrawer} />
      </Paper>

      <div className={styles.pagination__container}>
        <Text fz={14}>Rows: {transactions.length}</Text>
        <Pagination
          autoContrast
          color="#fff"
          total={1}
          classNames={{ control: styles.control, root: styles.pagination }}
        />
      </div>

      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        position="right"
        withCloseButton={false}
        size="30%"
      >
        <Flex justify="space-between" pb={28}>
          <Text fz={18} fw={600} c="#1D2939">
            Transaction Details
          </Text>

          <IconX onClick={closeDrawer} />
        </Flex>

        <Box>
          <Flex direction="column">
            <Text c="#8B8B8B" fz={12}>
              Amount Sent
            </Text>

            <Text c="#97AD05" fz={32} fw={600}>
              {formatNumber(selectedRequest?.amount || 0, true, "EUR")}
            </Text>
          </Flex>

          <Divider mt={30} mb={20} />

          <Text fz={16} mb={24}>
            Receiver Details
          </Text>

          <Flex direction="column" gap={30}>
            {/* <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Business Name:
              </Text>

              <Text fz={14}>{selectedRequest?.Account.Company.name}</Text>
            </Flex> */}

            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Account IBAN:
              </Text>

              <Text fz={14}>{selectedRequest?.recipientIban}</Text>
            </Flex>

            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Bank:
              </Text>

              <Text fz={14}>{selectedRequest?.recipientBankAddress}</Text>
            </Flex>
          </Flex>

          <Divider my={30} />

          <Text fz={16} mb={24}>
            Other Details
          </Text>

          <Flex direction="column" gap={30}>
            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Alert Type
              </Text>

              <Flex align="center">
                <IconArrowUpRight
                  color="#F04438"
                  size={16}
                  className={styles.table__td__icon}
                  // style={{ marginTop: "-20px" }}
                />

                <Text c="#F04438" fz={14}>
                  Debit
                </Text>
              </Flex>
            </Flex>

            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Date and Time
              </Text>

              <Text fz={14}>
                {dayjs(selectedRequest?.createdAt).format(
                  "DD MMMM, YYYY - HH:mm"
                )}
              </Text>
            </Flex>

            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Transaction ID
              </Text>

              <Text fz={14}>{selectedRequest?.id}</Text>
            </Flex>

            <Flex justify="space-between">
              <Text fz={14} c="#8B8B8B">
                Status:
              </Text>

              <Box bg="#FFFAEB" p={5} style={{ borderRadius: "3px" }}>
                <Flex align="center">
                  <IconPointFilled size={14} color="#C6A700" />
                  <Text c="#C6A700" tt="capitalize" fz={14}>
                    {selectedRequest?.status.toLocaleLowerCase()}
                  </Text>
                </Flex>
              </Box>
            </Flex>
          </Flex>
        </Box>
      </Drawer>
    </main>
  );
}
