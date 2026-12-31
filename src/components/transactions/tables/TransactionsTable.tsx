"use client";

import { Loader, TableTd, TableTr, UnstyledButton } from "@mantine/core";
import { IconArrowRight, IconDownload, IconTrash } from "@tabler/icons-react";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { money, toRow } from "@/lib/data/transactions/transactionRow";
import { hasReceipt } from "@/lib/data/transactions/transfers";
import styles from "@/components/transactions/styles/page.module.scss";
import type { TransactionType } from "@/lib/hooks/transactions";

/**
 * Transactions; a row opens its details. The last column downloads its receipt
 * (when it has one), or, for a draft, discards it.
 */
export default function TransactionsTable({ transactions, loading, filtered, setData, open, receiptFor, setReceiptFor, onDiscard }: {
  transactions: TransactionType[];
  loading: boolean;
  filtered: boolean;
  setData: (t: TransactionType) => void;
  open: () => void;
  receiptFor: TransactionType | null;
  setReceiptFor: (t: TransactionType | null) => void;
  /** a draft's delete button (only a DRAFT can be discarded) */
  onDiscard: (t: TransactionType) => void;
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
              <span className={styles.personName}>{capitalize(r.name)}</span>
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
                {r.from.amount == null ? r.from.currency : money(r.from.amount, r.from.currency)}
              </span>
            )}
            {r.to && (
              <>
                <IconArrowRight size={16} color="#344054" aria-label="to" />
                <span className={styles.money}>
                  <CountryFlag code={currencyFlagCode(r.to.currency)} size={16} round />
                  {r.to.amount == null ? r.to.currency : money(r.to.amount, r.to.currency)}
                </span>
              </>
            )}
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.status} data-tone={r.status.tone}>{r.status.label}</span>
        </TableTd>
        <TableTd>
          {/* a receipt only once the transfer is in review, cancelled, completed or failed */}
          {hasReceipt(t.status) && (
            <UnstyledButton
              className={styles.receiptBtn}
              aria-label={`Download the receipt for ${capitalize(r.name)}`}
              disabled={!!receiptFor}
              onClick={(e) => {
                e.stopPropagation();
                setReceiptFor(t);
              }}
            >
              {receiptFor?.id === t.id ? <Loader size={18} color="#97ad05" /> : <IconDownload size={22} stroke={1.75} />}
            </UnstyledButton>
          )}
          {String(t.status).toUpperCase() === "DRAFT" && (
            <UnstyledButton
              className={styles.receiptBtn}
              data-danger
              aria-label={`Delete the draft to ${capitalize(r.name)}`}
              onClick={(e) => {
                e.stopPropagation();
                onDiscard(t);
              }}
            >
              <IconTrash size={22} stroke={1.75} />
            </UnstyledButton>
          )}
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

/** "marcia cole" → "Marcia Cole": each word's first letter up, the rest left as sent */
const capitalize = (name: string) => name.replace(/(^|[\s'-])([^\s'-])/g, (_, sep: string, c: string) => sep + c.toUpperCase());

const TABLE_HEAD = ["Beneficiary", "Date", "Amount", "Status", "Receipt"];
const COLUMN_WIDTHS = ["30%", "18%", "26%", "16%", "10%"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "—";
