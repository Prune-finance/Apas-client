"use client";

import dayjs from "dayjs";
import { TableTr, TableTd } from "@mantine/core";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyTable from "@/ui/components/EmptyTable";
import { filteredSearch } from "@/lib/search";
import { TableComponent } from "@/ui/components/Table";
import { getUserType } from "@/lib/utils";
import advancedFormat from "dayjs/plugin/advancedFormat";
import type { Dispatch, SetStateAction } from "react";
import type { RequestData } from "@/lib/hooks/requests";

dayjs.extend(advancedFormat);

/** Account requests, filtered by the search; a row opens its drawer. */
export default function AccountRequestsTable({ requests, loading, debouncedSearch, setSelectedRequest, openDrawer }: {
  requests: RequestData[];
  loading: boolean;
  debouncedSearch: string;
  setSelectedRequest: Dispatch<SetStateAction<RequestData | null>>;
  openDrawer: () => void;
}) {
  const rows = filteredSearch(
    requests,
    ["firstName", "lastName", "country", "accountName"],
    debouncedSearch
  ).map((element, index) => (
    <TableTr
      style={{ cursor: "pointer" }}
      key={index}
      onClick={() => {
        setSelectedRequest(element);
        openDrawer();
      }}
    >
      <TableTd tt="capitalize">{element.firstName}</TableTd>
      <TableTd tt="capitalize">{element.lastName}</TableTd>
      <TableTd tt="capitalize">{element?.country}</TableTd>
      <TableTd tt="capitalize">{getUserType(element.accountType)}</TableTd>
      <TableTd>{dayjs(element.createdAt).format("Do MMMM, YYYY")}</TableTd>
      <TableTd>
        <BadgeComponent status={element.status} />
      </TableTd>

      {/* <TableTd className={`${styles.table__td}`}>
        <MenuComponent id={element.id} status={element.status} />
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
        text="When a request is created, it will appear here"
      />
    </>
  );
}

const tableHeaders = [
  "First Name",
  "Last Name",
  "Country(short)",
  "Type",
  "Date Created",
  "Status",
];
