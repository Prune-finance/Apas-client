"use client";

import { ActionIcon, Menu, TableTd, TableTr, UnstyledButton } from "@mantine/core";
import { IconDotsVertical } from "@tabler/icons-react";
import dayjs from "dayjs";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { savedAccountLine, savedCurrency, savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import { StatusBadge } from "@/components/beneficiaries/StatusBadge";
import styles from "@/components/beneficiaries/styles/styles.module.scss";
import type { SavedBeneficiary } from "@/lib/data/beneficiaries/types";

/** Saved beneficiaries; a name opens their details, the menu views or deletes. */
export default function BeneficiariesTable({ rows, loading, filtered, setViewing, setToDelete }: {
  rows: SavedBeneficiary[];
  loading: boolean;
  filtered: boolean;
  setViewing: (b: SavedBeneficiary | null) => void;
  setToDelete: (b: SavedBeneficiary | null) => void;
}) {
  const tableRows = rows.map((b) => {
    const currency = savedCurrency(b);
    return (
      <TableTr key={b.id}>
        <TableTd>
          <UnstyledButton className={styles.nameCell} onClick={() => setViewing(b)}>
            <span className={styles.avatar} aria-hidden="true">{savedInitials(b)}</span>
            <span className={styles.nameText}>
              <span className={styles.name}>{savedName(b)}</span>
              {b.alias && b.alias !== savedName(b) && <span className={styles.muted}>{b.alias}</span>}
            </span>
          </UnstyledButton>
        </TableTd>
        <TableTd>{b.type === "COMPANY" ? "Company" : "Individual"}</TableTd>
        <TableTd>
          <span className={styles.wrapText}>{savedAccountLine(b) || "—"}</span>
        </TableTd>
        <TableTd>
          <span className={styles.currencyCell}>
            {/* the currency's flag: the beneficiary's countryCode is where they are, not the currency */}
            <CountryFlag code={currencyFlagCode(currency)} size={20} round />
            {currency}
          </span>
        </TableTd>
        <TableTd>
          <StatusBadge status={b.status} />
        </TableTd>
        <TableTd>{b.createdAt ? dayjs(b.createdAt).format("DD MMM YYYY") : "—"}</TableTd>
        <TableTd>
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${savedName(b)}`}>
                <IconDotsVertical size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={() => setViewing(b)}>View details</Menu.Item>
              <Menu.Item color="red" onClick={() => setToDelete(b)}>Delete</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </TableTd>
      </TableTr>
    );
  });

  return (
    <>
      <TableComponent
        head={TABLE_HEAD}
        rows={tableRows}
        loading={loading}
        columnWidths={COLUMN_WIDTHS}
        className={styles.table}
      />
      <EmptyTable
        rows={tableRows}
        loading={loading}
        title={filtered ? "No beneficiaries match" : "You have no beneficiaries yet"}
        text={
          filtered
            ? "Try another search or clear your filters."
            : "Add a beneficiary and they'll show here, ready to pick when you send money."
        }
      />
    </>
  );
}

const TABLE_HEAD = ["Beneficiary", "Type", "Account details", "Currency", "Status", "Date added", "Actions"];
// Status gets room for "Pending verification"; account details for an IBAN
const COLUMN_WIDTHS = ["24%", "11%", "24%", "10%", "14%", "11%", "6%"];
