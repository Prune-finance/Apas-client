"use client";

import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";

/** API calls made with the live key (no data source yet: always empty). */
export default function ApiCallsTable() {
  return (
    <>
      <TableComponent head={tableHeaders} rows={[]} loading={false} />

      <EmptyTable
        rows={[]}
        loading={false}
        title="There are no api calls"
        text="When api calls are made, they will appear here"
      />
    </>
  );
}

const tableHeaders = ["API Calls", "Date & Time"];
