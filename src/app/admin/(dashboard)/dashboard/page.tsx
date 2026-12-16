"use client";

import { useMemo, useState } from "react";
import { Grid, GridCol, NativeSelect, Text, Flex, Box, Group } from "@mantine/core";

import { BarChart } from "@mantine/charts";

import Breadcrumbs from "@/ui/components/Breadcrumbs";
import { CardFour, CardOne, CardThree, DebitRequestCard, SeeAll } from "@/ui/components/Cards";
import styles from "@/ui/styles/page.module.scss";
import RecentTransactionsTable from "@/components/admin/dashboard/tables/RecentTransactionsTable";
import IssuedTransactionsPreviewTable from "@/components/admin/dashboard/tables/IssuedTransactionsPreviewTable";

import { useBusiness } from "@/lib/hooks/businesses";
import { useDebitRequests, useRequests } from "@/lib/hooks/requests";
import { useAccounts } from "@/lib/hooks/accounts";
import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";

dayjs.extend(advancedFormat);

import Link from "next/link";

import {
  useDefaultAccountTransactions,
  usePayoutTransactions,
  useTransactions,
} from "@/lib/hooks/transactions";

import Transaction from "@/lib/store/transaction";
import { TransactionDrawer } from "@/components/transactions/drawer";

export default function Home() {
  const [chartFrequency, setChartFrequency] = useState("Monthly");
  const { loading, meta, stats, statsMeta } = useBusiness({
    period: chartFrequency === "Monthly" ? "year" : "week",
  });
  const {
    data: selectedTrxData,
    close,
    opened: openedDrawer,
    open,
    setData,
  } = Transaction();
  const {
    loading: accountsLoading,
    meta: accountsMeta,
    accounts,
  } = useAccounts();
  const {
    loading: debitLoading,
    requests: debitRequests,
    revalidate: revalidateDebitReq,
  } = useDebitRequests({ limit: 4 });
  const {
    loading: requestsLoading,
    meta: requestMeta,
    requests,
  } = useRequests({ status: "PENDING" });

  const { loading: loadingTrx, transactions } = useTransactions(undefined, {
    limit: 4,
  });

  const { loading: loadingPayoutTrx, transactions: payoutTrx } =
    usePayoutTransactions({ limit: 4 });

  const { transactions: defaultTransactions, loading: loadingDefaultTrx } =
    useDefaultAccountTransactions({ limit: 4 });

  const data = stats;

  const cardFourItems = useMemo(() => {
    if (loading) return [];

    return requests.slice(0, 4).map((request) => {
      return {
        title: request.Company.name,
        date: request.createdAt,
        type: request.accountType,
        status: request.status,
        subText: (
          <Text fz={10} c="var(--prune-text-gray-400)">
            Number of Request:{" "}
            <Text
              inherit
              fw={600}
              component="span"
              c="var(--prune-text-gray-700)"
            >
              {100}
            </Text>
          </Text>
        ),
        link: `/admin/account-requests/${request.id}`,
      };
    });
  }, [requests, loading]);

  const cardTwoItems = useMemo(() => {
    if (debitLoading) return [];

    return debitRequests.slice(0, 3).map((request) => {
      return {
        title: request.Account.Company.name,
        amount: request.amount,
        subText: `Date Created: ${dayjs(request.createdAt).format(
          "DD MMM, YYYY"
        )}`,
        // subText: (
        //   <Text fz={10} c="var(--prune-text-gray-400)">
        //     Number of Request:{" "}
        //     <Text
        //       inherit
        //       fw={600}
        //       component="span"
        //       c="var(--prune-text-gray-700)"
        //     >
        //       {100}
        //     </Text>
        //   </Text>
        // ),
        // subText: "Date Created: 24th May, 2024",
        status: request.status,
      };
    });
  }, [debitRequests, debitLoading]);

  const cards = [
    {
      title: "Total Business",
      stat: loading ? 0 : meta?.total || 0,
      text: (
        <>
          There is a{" "}
          <Text bg="#ECFDF3" c="#12B76A" fz={9} span>
            +100%
          </Text>{" "}
          increase this month and a total of{" "}
          <Text bg="#FBFEE6" c="#97AD05" fz={9} span>
            {statsMeta?.weekCount || 0}
          </Text>{" "}
          new businesses this week
        </>
      ),
    },
  ];

  return (
    <main className={styles.main}>
      {/* <Breadcrumbs items={[{ title: "Dashboard", href: "/" }]} /> */}

      <div className={styles.grid__cards}>
        <Grid>
          <GridCol span={{ base: 12, lg: 9 }}>
            <Grid>
              <GridCol span={{ base: 12, sm: 4 }}>
                <CardOne
                  loading={loading}
                  title="Total Business"
                  stat={loading ? 0 : meta?.total || 0}
                  link="/admin/businesses"
                  // colored
                  text={
                    <>
                      There is a{" "}
                      <Text bg="#ECFDF3" c="#12B76A" fz={9} span>
                        +100%
                      </Text>{" "}
                      increase this month and a total of{" "}
                      <Text bg="#FBFEE6" c="#97AD05" fz={9} span>
                        {statsMeta?.weekCount || 0}
                      </Text>{" "}
                      new businesses this week
                    </>
                  }
                />
              </GridCol>

              <GridCol span={{ base: 12, sm: 4 }}>
                <Link href="/admin/account-requests?status=Active">
                  <CardOne
                    loading={requestsLoading}
                    stat={requestMeta?.approvedRequests || 0}
                    title="Approved Account Requests"
                    text={
                      <>
                        This shows the total number of approved account requests
                        for all businesses
                      </>
                    }
                  />
                </Link>
              </GridCol>

              <GridCol span={{ base: 12, sm: 4 }}>
                <Link href="/admin/account-requests?status=PENDING">
                  <CardOne
                    loading={requestsLoading}
                    stat={requestMeta?.pendingRequests || 0}
                    title="Pending Account Requests"
                    text={
                      <>
                        This shows the total number of pending account requests
                        for all businesses
                      </>
                    }
                  />
                </Link>
              </GridCol>

              <GridCol span={12}>
                <Grid className={styles.grid__cards__two}>
                  <GridCol
                    className={styles.grid__cards__charts}
                    span={{ base: 12, sm: 12, md: 12, lg: 12 }}
                    mt={5}
                  >
                    <div
                      className={styles.chart__container}
                      style={{ border: "1px solid #f2f4f7" }}
                    >
                      <div className={styles.container__text}>
                        <Text
                          tt="uppercase"
                          fz={10}
                          fw={600}
                          className={styles.text}
                        >
                          Business Overview
                        </Text>

                        <NativeSelect
                          classNames={{
                            wrapper: styles.select__wrapper,
                            input: styles.select__input,
                          }}
                          onChange={(event) =>
                            setChartFrequency(event.currentTarget.value)
                          }
                          data={["Monthly", "Weekly"]}
                        />
                      </div>

                      <BarChart
                        style={{ marginLeft: "-12px" }}
                        h={230}
                        data={data}
                        dataKey={chartFrequency === "Monthly" ? "month" : "day"}
                        barProps={{ barSize: 20, radius: 3 }}
                        series={[{ name: "registration", color: "#97AD05" }]}
                        tickLine="y"
                      />
                    </div>

                    <Grid mt={15}>
                      <GridCol
                        span={{ base: 12, md: 6 }}
                      >
                        <DebitRequestCard
                          title="Debit Requests"
                          link="/admin/requests"
                          stat={10}
                          // withBorder
                          requests={debitRequests.slice(0, 3)}
                          // requests={[]}
                          container
                          loading={debitLoading}
                          revalidate={revalidateDebitReq}
                        />
                      </GridCol>

                      <GridCol
                        span={{ base: 12, md: 6 }}
                        mih={340}
                      >
                        <CardFour
                          title="Account Creation"
                          link="/admin/account-requests"
                          items={cardFourItems}
                        />
                      </GridCol>
                    </Grid>
                  </GridCol>
                </Grid>
              </GridCol>
            </Grid>
          </GridCol>

          <GridCol span={{ base: 12, lg: 3 }}>
            <Grid>
              {/* Grid for Account Status */}

              <GridCol
                className={styles.grid__cards__side}
                span={{ md: 12, lg: 12 }}
                // mt={5}
              >
                <Grid className={styles.grid__cards__grid}>
                  <GridCol
                    span={{ base: 12, xs: 6, md: 3, lg: 12 }}
                    className={styles.grid__card}
                    mih={200}
                  >
                    <CardThree
                      title="Account Status"
                      bg="#ECFDF3"
                      color="#12B76A"
                      minTitle="Active Accounts"
                      amount={accountsMeta?.active || 0}
                      percentage="0"
                      // subTitle="Total Number of Active Accounts for all Business"
                    />
                  </GridCol>

                  <GridCol
                    span={{ base: 12, xs: 6, md: 3, lg: 12 }}
                    className={styles.grid__card}
                  >
                    <CardThree
                      title="Account Status"
                      bg="#EAECF0"
                      color="#667085"
                      minTitle="In-active Accounts"
                      amount={accountsMeta?.inactive || 0}
                      percentage="0"
                      // subTitle="Total Number of In-active Accounts for all Business"
                    />
                  </GridCol>

                  <GridCol
                    span={{ base: 12, xs: 6, md: 3, lg: 12 }}
                    className={styles.grid__card}
                    mih={200}
                  >
                    <CardThree
                      title="Account Status"
                      bg="#FEF3F2"
                      color="#D92D20"
                      minTitle="Deactivated Accounts"
                      amount={accountsMeta?.deactivated || 0}
                      percentage="0"
                      // subTitle="Total Number of Active Accounts for all Business"
                    />
                  </GridCol>

                  <GridCol
                    span={{ base: 12, xs: 6, md: 3, lg: 12 }}
                    className={styles.grid__card}
                    mih={200}
                  >
                    <CardThree
                      title="Account Status"
                      bg="#e6f0ff"
                      color="#0047b3"
                      minTitle="Frozen Accounts"
                      amount={accountsMeta?.frozen || 0}
                      percentage="0"
                      // subTitle="Total Number of Active Accounts for all Business"
                    />
                  </GridCol>
                </Grid>
              </GridCol>
            </Grid>
          </GridCol>
        </Grid>

        {/* Business  Account transactions & PAYOUTs Transactions */}
        <Grid mt={15}>
          <GridCol span={{ base: 12, lg: 6 }} mih={345}>
            <div
              className={styles.payout__table}
              style={{ border: "1px solid #f2f4f7" }}
            >
              <Flex justify="space-between" align="center">
                <Text className={styles.table__text} lts={0.5} fz={10} fw={600}>
                  Business Account transactions
                </Text>

                <Link href={"/admin/transactions?tab=business-accounts"}>
                  <SeeAll />
                </Link>
              </Flex>

              <RecentTransactionsTable
                transactions={defaultTransactions}
                loading={loadingDefaultTrx}
                headers={businessAccHeaders}
                emptyText="No business account history."
                onSelect={(element) => {
                  open();
                  setData(element);
                }}
              />
            </div>
          </GridCol>

          <GridCol span={{ base: 12, lg: 6 }} mih={345}>
            <div
              className={styles.payout__table}
              style={{ border: "1px solid #f2f4f7" }}
            >
              <Flex justify="space-between" align="center">
                <Text className={styles.table__text} lts={0.5} fz={10} fw={600}>
                  Payouts Transactions
                </Text>

                <Link href={"/admin/transactions?tab=payout-accounts"}>
                  <SeeAll />
                </Link>
              </Flex>

              <RecentTransactionsTable
                transactions={payoutTrx}
                loading={loadingPayoutTrx}
                headers={payoutHeaders}
                emptyText="No payout history."
                onSelect={(element) => {
                  open();
                  setData(element);
                }}
              />
            </div>
          </GridCol>
        </Grid>

        <Grid>
          <GridCol span={12}>
            <Box style={{ border: "1px solid #f2f4f7" }} p={15} mt={15}>
              <Group justify="space-between">
                <Text tt="uppercase" fz={10} fw={600} className={styles.text}>
                  Issued Account transactions
                </Text>

                <Link href="/admin/transactions?tab=issued-accounts">
                  <SeeAll />
                </Link>
              </Group>

              <IssuedTransactionsPreviewTable transactions={transactions} loading={loadingTrx} />
            </Box>
          </GridCol>
        </Grid>
      </div>

      {selectedTrxData && (
        <TransactionDrawer
          currency={selectedTrxData?.currencyType ?? "EUR"}
          opened={openedDrawer}
          close={close}
          selectedRequest={selectedTrxData}
        />
      )}
    </main>
  );
}

const payoutHeaders = ["Senders name", "Beneficiary", "Amount", "Status"];
const businessAccHeaders = [
  "Business name",
  "Account name",
  "Amount",
  "Status",
];
