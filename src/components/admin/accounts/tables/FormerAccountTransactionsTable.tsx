"use client";

import dayjs from "dayjs";
import Image from "next/image";
import { Table, TableScrollContainer } from "@mantine/core";
import { Text } from "@mantine/core";
import { TableTr, TableTd, TableTbody } from "@mantine/core";
import { Flex, TableTh, TableThead } from "@mantine/core";
import styles from "@/components/admin/accounts/styles/former-single/transactions/styles.module.scss";
import { IconArrowUpRight } from "@tabler/icons-react";
import { DynamicSkeleton } from "@/lib/static";
import { formatNumber } from "@/lib/utils";
import EmptyImage from "@/assets/img/empty.png";
import type { TransactionType } from "@/lib/hooks/transactions";

/** The account's transactions (former single-account view). */
export default function FormerAccountTransactionsTable({ transactions, loading }: {
  transactions: TransactionType[];
  loading: boolean;
}) {
  const rows = transactions.map((element) => (
    <TableTr key={element.id}>
      <TableTd className={styles.table__td}>{element.recipientIban}</TableTd>
      <TableTd className={styles.table__td}>
        {element.recipientBankAddress}
      </TableTd>
      <TableTd className={styles.table__td}>{element.reference}</TableTd>
      {/* <TableTd className={styles.table__td}>{dayjs().format()}</TableTd> */}
      <TableTd className={`${styles.table__td}`}>
        <IconArrowUpRight
          color="#D92D20"
          size={16}
          className={styles.table__td__icon}
        />
        {formatNumber(element.amount, true, "EUR")}
        {/* <Text fz={12}></Text> */}
      </TableTd>
      <TableTd className={styles.table__td}>
        {dayjs(element.createdAt).format("DD MMM, YYYY")}
      </TableTd>
      <TableTd className={styles.table__td}>
        <div className={styles.table__td__status}>
          {/* <IconPointFilled size={14} color="#12B76A" /> */}
          <Text
            tt="capitalize"
            fz={10}
            fw={700}
            c={element.status === "PENDING" ? "#F79009" : "#12B76A"}
          >
            {element.status}
          </Text>
        </div>
      </TableTd>
    </TableTr>
  ));

  return (
    <>
      <TableScrollContainer minWidth={500}>
        <Table className={styles.table} verticalSpacing="md">
          <TableThead>
            <TableTr>
              <TableTh className={styles.table__th}>Recipient IBAN</TableTh>
              <TableTh className={styles.table__th}>Bank</TableTh>
              <TableTh className={styles.table__th}>Reference</TableTh>
              <TableTh className={styles.table__th}>Amount</TableTh>
              <TableTh className={styles.table__th}>Date Created</TableTh>
              <TableTh className={styles.table__th}>Status</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>{loading ? DynamicSkeleton(0) : rows}</TableTbody>
        </Table>
      </TableScrollContainer>

      {!loading && !!!rows.length && (
        <Flex direction="column" align="center" mt={70}>
          <Image src={EmptyImage} alt="no content" width={156} height={120} />
          <Text mt={14} fz={14} c="#1D2939">
            There are no transactions.
          </Text>
          <Text fz={10} c="#667085">
            When a transaction is recorded, it will appear here
          </Text>
        </Flex>
      )}
    </>
  );
}
