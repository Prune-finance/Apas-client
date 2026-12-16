"use client";

import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { TableTd, TableTr, Text } from "@mantine/core";

import type { AccountData } from "@/lib/hooks/accounts";
import { formatNumber, getUserType } from "@/lib/utils";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyTable from "@/ui/components/EmptyTable";
import { TableComponent } from "@/ui/components/Table";
import styles from "@/components/accounts/styles/styles.module.scss";

/**
 * Issued accounts in one currency; a row opens the account. EUR accounts show
 * their account number, GBP / USD their IBAN (or account number) and link
 * with ?currency=.
 */
export default function IssuedAccountsTable({
  accounts,
  loading,
  currency,
}: {
  accounts: AccountData[] | null | undefined;
  loading: boolean;
  currency: "EUR" | "GBP" | "USD";
}) {
  const router = useRouter();
  const href = (id: string) =>
    currency === "EUR" ? `/accounts/${id}` : `/accounts/${id}?currency=${currency}`;

  const rows = (accounts ?? []).map((element, index) => (
    <TableTr key={index} style={{ cursor: "pointer" }}>
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
        tt="capitalize"
      >
        {/* {`${element.accountName}`}{" "} */}
        <Text fz={12} inline tt="capitalize">
          {element.accountName}

          <Text span inherit fz={12} c="#c6a700" fw={600}>
            {element.staging === "TEST" ? " (TEST)" : ""}
          </Text>
        </Text>
      </TableTd>
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
      >
        {currency === "EUR" ? element.accountNumber : element.accountIban ?? element.accountNumber}
      </TableTd>
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
      >
        {formatNumber(element.accountBalance, true, currency)}
      </TableTd>
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
        tt="capitalize"
      >
        {getUserType(element.type ?? "USER")}
      </TableTd>
      {/* <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
      >
        {element.Company.name}
      </TableTd> */}
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={`${styles.table__td}`}
      >
        {dayjs(element.createdAt).format("ddd DD MMM YYYY")}
      </TableTd>
      <TableTd
        onClick={() => router.push(href(element.id))}
        className={styles.table__td}
      >
        <BadgeComponent status={element.status} active />
      </TableTd>

      {/* <TableTd className={`${styles.table__td}`}>
        <MenuComponent id={element.id} status={element.status} />
      </TableTd> */}
    </TableTr>
  ));

  return (
    <>
      <TableComponent head={tableHeaders} rows={rows} loading={loading} />
      <EmptyTable rows={rows} loading={loading} title="There are no accounts" text="When an account is created, it will appear here" />
    </>
  );
}

const tableHeaders = [
  "Account Name",
  "IBAN",
  "Account Balance",
  "Account Type",
  // "Business",
  "Date Created",
  "Status",
  // "Action",
];
