"use client";

import { TableTd, TableTr } from "@mantine/core";
import dayjs from "dayjs";
import { TableComponent } from "@/ui/components/Table";
import { BadgeComponent } from "@/ui/components/Badge";
import EmptyTable from "@/ui/components/EmptyTable";
import advancedFormat from "dayjs/plugin/advancedFormat";
import relativeTime from "dayjs/plugin/relativeTime";
import type { AdminData } from "@/lib/hooks/admins";

dayjs.extend(advancedFormat);
dayjs.extend(relativeTime);

/** A business's users. */
export default function BusinessUsersTable({ users, loading, active, handleRowClick }: {
  users: AdminData[];
  loading: boolean;
  active: number;
  handleRowClick: (userId: string) => void;
}) {
  const rows = users.map((element, index) => (
    <TableTr
      key={index}
      onClick={() => handleRowClick(element.id)}
      style={{ cursor: "pointer" }}
    >
      <TableTd tt="lowercase" style={{ wordBreak: "break-word" }} w="20%">
        {element.email}
      </TableTd>

      <TableTd>{"User"}</TableTd>
      <TableTd>{dayjs(element.createdAt).format("ddd DD MMM YYYY")}</TableTd>
      <TableTd>
        {element.lastLogin ? dayjs(element.lastLogin).fromNow() : "Nil"}
      </TableTd>

      <TableTd>
        <BadgeComponent
          status={
            element.status === "INVITE_PENDING" ? "PENDING" : element.status
          }
          active
        />
      </TableTd>
    </TableTr>
  ));

  return (
    <>
      <TableComponent
        head={tableHeaders}
        rows={rows}
        loading={loading}
        // layout="auto"
      />

      <EmptyTable
        title="There are no users for this business."
        text="When a user is added, it will appear here"
        loading={loading}
        rows={rows}
      />
    </>
  );
}

const tableHeaders = [
  "Email",
  "Role",
  "Date Created",
  "Last Active",
  "Status",
  // "Action",
];
