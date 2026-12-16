"use client";

import Image from "next/image";
import styles from "@/components/admin/accounts/styles/former-single/styles.module.scss";
import { Flex, Table, TableScrollContainer, TableTbody, TableTd, TableTr, Text } from "@mantine/core";
import { IconArrowUpRight } from "@tabler/icons-react";
import { formatNumber } from "@/lib/utils";
import dayjs from "dayjs";
import { DynamicSkeleton } from "@/lib/static";
import EmptyImage from "@/assets/img/empty.png";
import type { TransactionType } from "@/lib/hooks/transactions";

/** The account's latest transactions (former single-account view). */
export default function FormerAccountRecentTransactionsTable({ transactions, loading }: {
  transactions: TransactionType[];
  loading: boolean;
}) {
  const rows = transactions.map((element) => (
    <TableTr key={element.id}>
      <TableTd className={styles.table__td}>{element.recipientIban}</TableTd>
      <TableTd className={styles.table__td}>
        {element.recipientBankAddress}
      </TableTd>
      <TableTd className={styles.table__td}>
        {dayjs(element.createdAt).format("DD MMM, YYYY")}
      </TableTd>
      <TableTd className={`${styles.table__td}`}>
        <IconArrowUpRight
          color="#D92D20"
          size={16}
          className={styles.table__td__icon}
        />
        {formatNumber(element.amount, true, "EUR")}
        {/* <Text fz={12}></Text> */}
      </TableTd>
      <TableTd className={styles.table__td}>{element.recipientBic}</TableTd>
      <TableTd className={styles.table__td}>
        <div className={styles.table__td__status}>
          {/* <IconPointFilled size={14} color="#12B76A" /> */}
          <Text
            tt="capitalize"
            fz={12}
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
      <TableScrollContainer
        className={styles.table__container}
        minWidth={500}
      >
        <Table className={styles.table} verticalSpacing="md">
          {/* <TableTbody>{rows}</TableTbody> */}
          <TableTbody>{loading ? DynamicSkeleton(1) : rows}</TableTbody>
        </Table>

        {!loading && !!!rows.length && (
          <Flex direction="column" align="center" mt={50}>
            <Image
              src={EmptyImage}
              alt="no content"
              width={126}
              height={96}
            />
            <Text mt={14} fz={14} c="#1D2939">
              There are no transactions.
            </Text>
            <Text fz={10} c="#667085">
              When a transaction is recorded, it will appear here
            </Text>
          </Flex>
        )}
      </TableScrollContainer>
    </>
  );
}
