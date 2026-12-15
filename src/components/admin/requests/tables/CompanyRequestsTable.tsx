"use client";

import dayjs from "dayjs";
import { TableTd } from "@mantine/core";
import { TableTr } from "@mantine/core";
import styles from "@/ui/styles/accounts.module.scss";
import { formatNumber } from "@/lib/utils";
import { BusinessFilterType } from "@/lib/data/admin/businesses/schema";
import Filter from "@/ui/components/Filter";
import { filteredSearch } from "@/lib/search";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import { BadgeComponent } from "@/ui/components/Badge";
import { debitTableHeaders } from "@/lib/static";
import type { Dispatch, SetStateAction } from "react";
import type { UseFormReturnType } from "@mantine/form";
import type { DebitRequest } from "@/lib/hooks/requests";

/** A business's requests (or debit requests), filtered by the search; a row opens its drawer. */
export default function CompanyRequestsTable({ tab, requests, loading, debouncedSearch, form, openedFilter, toggle, setSelectedRequest, openDrawer }: {
  tab: string;
  requests: DebitRequest[];
  loading: boolean;
  debouncedSearch: string;
  form: UseFormReturnType<BusinessFilterType>;
  openedFilter: boolean;
  toggle: () => void;
  setSelectedRequest: Dispatch<SetStateAction<DebitRequest | null>>;
  openDrawer: () => void;
}) {
  const rows = filteredSearch(
    requests,
    ["destinationFirstName", "destinationLastName"],
    debouncedSearch
  ).map((element, index) => (
    <TableTr
      key={index}
      onClick={() => {
        setSelectedRequest(element);
        openDrawer();
      }}
      style={{ cursor: "pointer" }}
    >
      <TableTd>{element.Account.accountName}</TableTd>
      <TableTd className={styles.table__td}>
        {formatNumber(element.amount, true, "EUR")}
      </TableTd>

      <TableTd>
        {dayjs(element.createdAt).format("DD, MMM, YYYY - hh:mm A")}
      </TableTd>
      <TableTd className={`${styles.table__td}`}>
        <BadgeComponent status={element.status} />
      </TableTd>

      {/* <TableTd
        className={`${styles.table__td}`}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuComponent request={element} />
      </TableTd> */}
    </TableTr>
  ));

  return (
    <>
      {tab.toLowerCase() !== "debit" ? (
        <>
          <Filter<BusinessFilterType>
            opened={openedFilter}
            toggle={toggle}
            form={form}
          />

          <TableComponent head={tableHeaders} rows={rows} loading={loading} />

          <EmptyTable
            loading={loading}
            rows={rows}
            title="There are no request"
            text="When a request is made, it will appear here"
          />
        </>
      ) : (
        <>
          <TableComponent
            head={debitTableHeaders}
            rows={rows}
            loading={loading}
          />

          <EmptyTable
            rows={rows}
            loading={loading}
            title="There are no debit requests"
            text="When a debit request is made, it will appear here"
          />
        </>
      )}
    </>
  );
}

const tableHeaders = [
  "Business Name",
  // "Number of Requests",
  // "Contact Email",
  "Date Created",
  "Status",
  "Action",
];
