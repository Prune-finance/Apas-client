"use client";

import { TableTr, TableTd } from "@mantine/core";
import styles from "@/ui/styles/accounts.module.scss";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import { BadgeComponent } from "@/ui/components/Badge";
import type { BusinessData } from "@/lib/hooks/businesses";

/** Businesses with account requests; a row opens the business's requests. */
export default function BusinessAccountRequestsTable({ businesses, loading, active, handleRowClick }: {
  businesses: BusinessData[];
  loading: boolean;
  active: number;
  handleRowClick: (id: string) => void;
}) {
  const rows = businesses.map((element, index) => (
    <TableTr
      key={index}
      onClick={() => handleRowClick(element.id)}
      style={{ cursor: "pointer" }}
    >
      <TableTd className={styles.table__td}>{`${element.name}`}</TableTd>
      <TableTd className={styles.table__td} tt="capitalize">
        {element.accountRequestCount}
      </TableTd>
      <TableTd className={`${styles.table__td}`}>
        {element?.contactEmail}
      </TableTd>
      <TableTd className={`${styles.table__td}`}>
        <BadgeComponent status={element.companyStatus} active />
      </TableTd>
    </TableTr>
  ));

  return (
    <>
      <TableComponent
        head={tableHeaders}
        rows={rows}
        loading={loading}
        // mt={30}
      />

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
  "Business Name",
  "Number of Requests",
  // "Type",
  "Contact Email",
  "Status",
  // "Action",
];
