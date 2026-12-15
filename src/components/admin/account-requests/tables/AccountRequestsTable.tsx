"use client";

import { TableTr, TableTd } from "@mantine/core";
import dayjs from "dayjs";
import { getUserType } from "@/lib/utils";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import { BadgeComponent } from "@/ui/components/Badge";
import type { RequestData } from "@/lib/hooks/requests";

/** One business's account requests. */
export default function AccountRequestsTable({ requests, loading, handleRowClick }: {
  requests: RequestData[];
  loading: boolean;
  handleRowClick: (id: string, status: string, accountId: string) => void;
}) {
  const rows = requests.map((element, index) => (
    <TableTr
      key={index}
      onClick={() =>
        handleRowClick(element.id, element.status, element.Account?.id ?? "")
      }
      style={{ cursor: "pointer" }}
    >
      <TableTd tt="capitalize">{element.firstName}</TableTd>
      <TableTd tt="capitalize">{element.lastName}</TableTd>
      <TableTd tt="capitalize">{getUserType(element.accountType)}</TableTd>
      <TableTd>{element?.country}</TableTd>
      <TableTd>{element?.Currency?.symbol}</TableTd>
      <TableTd>{dayjs(element.createdAt).format("ddd DD MMM YYYY")}</TableTd>
      <TableTd>
        <BadgeComponent status={element.status} />
      </TableTd>

      {/* <TableTd
        className={`${styles.table__td}`}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuComponent id={element.id} />
      </TableTd> */}
    </TableTr>
  ));

  return (
    <>
      <TableComponent head={tableHeaders} rows={rows} loading={loading} />

      <EmptyTable
        rows={rows}
        loading={loading}
        title="There are no account requests"
        text="When a request is created, it will appear here."
      />
    </>
  );
}

const tableHeaders = [
  "First Name",
  "Last Name",
  "User Type",
  "Country",
  "Currency",
  "Date Created",
  "Status",
  // "Action",
];
