"use client";

import { ActionIcon, Menu, TableTd, TableTr } from "@mantine/core";
import { IconArrowRight, IconDots } from "@tabler/icons-react";
import dayjs from "dayjs";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import type { AdminTransferRow } from "@/lib/api/admin-send-money";
import { ACTION_LABEL, actionsFor, TransferAction } from "@/lib/data/admin/customerTransfers";
import { statusOf } from "@/lib/data/transactions/transactionRow";
import { money2 } from "@/lib/data/transactions/transferDetails";
import pageStyles from "@/components/transactions/styles/page.module.scss";
import styles from "@/components/admin/transactions/styles/customerTransfers.module.scss";

const TABLE_HEAD = ["Transfer", "Company", "Beneficiary", "Amount", "Status", "Action"];
const COLUMN_WIDTHS = ["17%", "17%", "16%", "22%", "14%", "14%"];

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);
const capitalize = (text: string) => text.replace(/(^|[\s'-])([^\s'-])/g, (_, sep: string, c: string) => sep + c.toUpperCase());

function Money({ amount, currency }: { amount: unknown; currency: string }) {
  const n = num(amount);
  return (
    <span className={styles.money}>
      <CountryFlag code={currencyFlagCode(currency)} size={16} round />
      {Number.isNaN(n) ? currency : money2(n, currency)}
    </span>
  );
}

/**
 * Customers' transfers. A row opens its details; its menu offers only the
 * actions the transfer's status allows (Retry payout needs the payouts, so it's
 * in the details only).
 */
export default function CustomerTransfersTable({
  transfers,
  loading,
  filtered,
  failed,
  onOpen,
  onAction,
}: {
  transfers: AdminTransferRow[];
  loading: boolean;
  filtered: boolean;
  /** the list couldn't load: no "no transfers" message under the error */
  failed?: boolean;
  onOpen: (t: AdminTransferRow) => void;
  onAction: (t: AdminTransferRow, action: TransferAction) => void;
}) {
  const rows = transfers.map((t) => {
    const status = statusOf(t.status);
    const at = dayjs(t.createdAt);
    const received = num(t.amountReceived);
    const actions = actionsFor(t);

    return (
      <TableTr key={t.id} className={styles.row} onClick={() => onOpen(t)}>
        <TableTd>
          <span className={styles.stack}>
            <strong className={styles.ref}>{t.reference}</strong>
            <span className={styles.sub}>{at.isValid() ? at.format("DD MMM YYYY, h:mmA") : "—"}</span>
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.stack}>
            <span className={styles.strong}>{t.company?.name || "—"}</span>
            {t.stage && (
              <span className={styles.stage} data-stage={t.stage.toUpperCase()}>
                {t.stage.toUpperCase() === "LIVE" ? "Live" : "Test"}
              </span>
            )}
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.stack}>
            <span className={styles.strong}>{t.beneficiaryName ? capitalize(t.beneficiaryName) : "—"}</span>
            {t.collectionBank && <span className={styles.sub}>Pays into {t.collectionBank}</span>}
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.stack}>
            <span className={styles.amount}>
              <Money amount={t.totalDebit} currency={t.sourceCurrency} />
              <IconArrowRight size={14} color="#344054" aria-label="to" />
              <Money amount={t.receiveAmount} currency={t.targetCurrency} />
            </span>
            {!Number.isNaN(received) && received > 0 && (
              <span className={styles.sub}>Received {money2(received, t.sourceCurrency)}</span>
            )}
          </span>
        </TableTd>
        <TableTd>
          <span className={pageStyles.status} data-tone={status.tone}>
            {status.label}
          </span>
        </TableTd>
        <TableTd onClick={(e) => e.stopPropagation()}>
          <span className={styles.rowActions}>
            <button type="button" className={styles.viewBtn} onClick={() => onOpen(t)}>
              View
            </button>
            {actions.length > 0 && (
              <Menu position="bottom-end" withinPortal shadow="md" radius={8} width={200}>
                <Menu.Target>
                  <ActionIcon variant="subtle" color="gray" aria-label={`Actions for ${t.reference}`}>
                    <IconDots size={18} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  {actions.map((a) => (
                    <Menu.Item key={a} color={a === "reject" ? "red" : undefined} onClick={() => onAction(t, a)}>
                      {ACTION_LABEL[a]}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            )}
          </span>
        </TableTd>
      </TableTr>
    );
  });

  return (
    <>
      <TableComponent head={TABLE_HEAD} columnWidths={COLUMN_WIDTHS} rows={rows} loading={loading} />
      {!failed && <EmptyTable
        rows={transfers}
        loading={loading}
        title={filtered ? "No transfers match" : "There are no customer transfers"}
        text={filtered ? "Try another status, currency or reference." : "Customers' transfers will be shown here"}
      />}
    </>
  );
}
