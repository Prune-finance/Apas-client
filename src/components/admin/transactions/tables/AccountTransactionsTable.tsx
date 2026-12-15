"use client";

import EmptyTable from "@/ui/components/EmptyTable";
import { TableComponent } from "@/ui/components/Table";
import { IssuedAccountTableHeaders } from "@/lib/static";
import { IssuedTransactionTableRows } from "@/ui/components/TableRows";
import type { TransactionType } from "@/lib/hooks/transactions";

/** One account's transactions. */
export default function AccountTransactionsTable({ transactions, loading }: {
  transactions: TransactionType[];
  loading: boolean;
}) {
  return (
    <>
      <TableComponent
        rows={<IssuedTransactionTableRows data={transactions} noLink />}
        loading={loading}
        head={IssuedAccountTableHeaders}
      />

      <EmptyTable
        rows={transactions}
        loading={loading}
        title="There are no transactions"
        text="When a transaction is recorded, it will appear here"
      />
    </>
  );
}
