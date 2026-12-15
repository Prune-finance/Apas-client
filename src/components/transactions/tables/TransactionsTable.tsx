"use client";

import { Loader, TableTd, TableTr, UnstyledButton } from "@mantine/core";
import { IconArrowRight, IconDownload } from "@tabler/icons-react";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { money, toRow } from "@/lib/data/transactions/transactionRow";
import styles from "@/components/transactions/styles/page.module.scss";
import type { TransactionType } from "@/lib/hooks/transactions";

/** Transactions; a row opens its details, the last column downloads its receipt. */
export default function TransactionsTable({ transactions, loading, filtered, setData, open, receiptFor, setReceiptFor }: {
  transactions: TransactionType[];
  loading: boolean;
  filtered: boolean;
  setData: (t: TransactionType) => void;
  open: () => void;
  receiptFor: TransactionType | null;
  setReceiptFor: (t: TransactionType | null) => void;
}) {
  const rows = transactions.map((t) => {
    const r = toRow(t);
    return (
      <TableTr
        key={r.id}
        className={styles.row}
        onClick={() => {
          setData(t);
          open();
        }}
      >
        <TableTd>
          <div className={styles.person}>
            <span className={styles.avatar} aria-hidden="true">{initials(r.name)}</span>
            <span className={styles.personText}>
              <span className={styles.personName}>{r.name}</span>
              {r.account && <span className={styles.sub}>{r.account}</span>}
            </span>
          </div>
        </TableTd>
        <TableTd>
          <span className={styles.dateCell}>
            <span>{r.date}</span>
            <span className={styles.sub}>{r.time}</span>
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.amount}>
            {r.from && (
              <span className={styles.money}>
                <CountryFlag code={currencyFlagCode(r.from.currency)} size={16} round />
                {money(r.from.amount, r.from.currency)}
              </span>
            )}
            {r.to && (
              <>
                <IconArrowRight size={16} color="#344054" aria-label="to" />
                <span className={styles.money}>
                  <CountryFlag code={currencyFlagCode(r.to.currency)} size={16} round />
                  {money(r.to.amount, r.to.currency)}
                </span>
              </>
            )}
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.status} data-tone={r.status.tone}>{r.status.label}</span>
        </TableTd>
        <TableTd>
          <UnstyledButton
            className={styles.receiptBtn}
            aria-label={`Download the receipt for ${r.name}`}
            disabled={!!receiptFor}
            onClick={(e) => {
              e.stopPropagation();
              setReceiptFor(t);
            }}
          >
            {receiptFor?.id === t.id ? <Loader size={18} color="#97ad05" /> : <IconDownload size={22} stroke={1.75} />}
          </UnstyledButton>
        </TableTd>
      </TableTr>
    );
  });

  return (
    <>
      <TableComponent
        head={TABLE_HEAD}
        rows={rows}
        loading={loading}
        columnWidths={COLUMN_WIDTHS}
        className={styles.table}
      />
      <EmptyTable
        rows={rows}
        loading={loading}
        title={filtered ? "No transactions match" : "There are no transactions"}
        text={filtered ? "Try another search or clear your filters." : "When a transaction is made, it will appear here"}
      />
    </>
  );
}

const TABLE_HEAD = ["Beneficiary", "Date", "Amount", "Status", "Receipt"];
const COLUMN_WIDTHS = ["30%", "18%", "26%", "16%", "10%"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "—";
