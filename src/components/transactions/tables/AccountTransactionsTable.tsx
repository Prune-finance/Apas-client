"use client";

import { formatNumber } from "@/lib/utils";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyTable from "@/ui/components/EmptyTable";
import { TableComponent } from "@/ui/components/Table";
import { TableTd, TableTr } from "@mantine/core";
import dayjs from "dayjs";
import styles from "@/components/transactions/styles/styles.module.scss";
import { IssuedAccountTableHeaders } from "@/lib/static";
import { AmountGroup } from "@/ui/components/AmountGroup";
import advancedFormat from "dayjs/plugin/advancedFormat";
import type { Dispatch, SetStateAction } from "react";
import type { TransactionType } from "@/lib/hooks/transactions";

dayjs.extend(advancedFormat);

/** One account's transactions; a row opens its drawer. */
export default function AccountTransactionsTable({ transactions, loading, currencyCode, setSelectedRequest, openDrawer }: {
  transactions: TransactionType[];
  loading: boolean;
  currencyCode: string;
  setSelectedRequest: Dispatch<SetStateAction<TransactionType | null>>;
  openDrawer: () => void;
}) {
  const rows = transactions.map((element) => (
    <TableTr
      key={element.id}
      onClick={() => {
        setSelectedRequest(element);
        openDrawer();
      }}
      style={{ cursor: "pointer" }}
    >
      <TableTd className={styles.table__td}>{element.senderIban}</TableTd>
      <TableTd>{"N/A"}</TableTd>
      <TableTd className={styles.table__td}>
        {element.recipientName || element.recipientIban}
      </TableTd>
      <TableTd className={styles.table__td}>
        <AmountGroup type={element.type} fz={12} fw={400} />
      </TableTd>
      <TableTd className={styles.table__td}>
        {formatNumber(element.amount, true, currencyCode)}
      </TableTd>
      <TableTd className={styles.table__td}>{element.reference}</TableTd>

      <TableTd className={styles.table__td}>
        {dayjs(element.createdAt).format("Do MMMM, YYYY - hh:mm a")}
      </TableTd>
      <TableTd className={styles.table__td}>
        <BadgeComponent status={element.status} />
      </TableTd>
    </TableTr>
  ));

  return (
    <>
      <TableComponent
        rows={rows}
        loading={loading}
        head={IssuedAccountTableHeaders}
      />

      <EmptyTable
        rows={rows}
        loading={loading}
        title="There are no transactions"
        text="When a transaction is recorded, it will appear here"
      />
    </>
  );
}
