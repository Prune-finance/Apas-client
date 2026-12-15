"use client";

import type { TransactionType } from "@/lib/hooks/transactions";
import { IssuedAccountTableHeaders } from "@/lib/static";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import { IssuedTransactionTableRows } from "@/ui/components/TableRows";

/** The admin dashboard's latest issued-account transactions (the first 4). */
export default function IssuedTransactionsPreviewTable({
  transactions,
  loading,
}: {
  transactions: TransactionType[];
  loading: boolean;
}) {
  return (
    <>
      <TableComponent
        head={IssuedAccountTableHeaders}
        rows={
          <IssuedTransactionTableRows data={transactions.slice(0, 4)} />
        }
        loading={loading}
        noBg
      />

      <EmptyTable
        loading={loading}
        rows={transactions}
        title="There is no transaction"
        text="When a transaction is created it will appear here"
      />
    </>
  );
}
