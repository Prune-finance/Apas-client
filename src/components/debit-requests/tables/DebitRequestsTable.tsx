"use client";

import dayjs from "dayjs";
import { TableTr, TableTd } from "@mantine/core";
import styles from "@/components/debit-requests/styles/styles.module.scss";
import { formatNumber } from "@/lib/utils";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyTable from "@/ui/components/EmptyTable";
import { TableComponent } from "@/ui/components/Table";
import advancedFormat from "dayjs/plugin/advancedFormat";
import type { Dispatch, SetStateAction } from "react";
import type { DebitRequest } from "@/lib/hooks/requests";

dayjs.extend(advancedFormat);

/** Debit requests; a row opens its drawer. */
export default function DebitRequestsTable({ requests, loading, setSelectedRequest, openDrawer }: {
  requests: DebitRequest[];
  loading: boolean;
  setSelectedRequest: Dispatch<SetStateAction<DebitRequest | null>>;
  openDrawer: () => void;
}) {
  const rows = requests.map((element, index) => (
    <TableTr
      style={{ cursor: "pointer" }}
      key={index}
      onClick={() => {
        setSelectedRequest(element);
        openDrawer();
      }}
    >
      {/* <TableTd className={styles.table__td}>
        {element.Account.Company.name}
      </TableTd> */}
      <TableTd className={styles.table__td}>
        {formatNumber(element.amount, true, "EUR")}
      </TableTd>
      <TableTd className={styles.table__td}>
        {element.Account.accountName}
      </TableTd>
      <TableTd className={`${styles.table__td}`}>
        {dayjs(element.createdAt).format("Do MMMM YYYY - hh:mma")}
      </TableTd>
      <TableTd className={styles.table__td}>
        <BadgeComponent status={element.status} />
      </TableTd>
    </TableTr>
  ));

  return (
    <>
      <TableComponent rows={rows} head={tableHeaders} loading={loading} />

      <EmptyTable
        rows={rows}
        loading={loading}
        title="There are no debit requests"
        text="When a request is created, it will appear here"
      />
    </>
  );
}

const tableHeaders = [
  // "Business Name",
  "Amount",
  "Source Account",
  "Date Created",
  "Status",
];
