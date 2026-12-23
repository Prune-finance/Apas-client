"use client";

import Image from "next/image";
import { TableTd, TableTr } from "@mantine/core";
import dayjs from "dayjs";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { amountText } from "@/lib/data/beneficiaries/listRow";
import type { BeneficiaryPayment, PaymentAction, PaymentStatus } from "@/lib/data/beneficiaries/sample";
import downloadIcon from "@/assets/icons/beneficiaries/download.svg";
import listStyles from "@/components/beneficiaries/styles/list.module.scss";
import styles from "@/components/beneficiaries/styles/detail.module.scss";

const TABLE_HEAD = ["Date", "Reference", "Amount", "Status", "Actions"];
// Figma: Date 112px, the rest share what's left
const COLUMN_WIDTHS = [116, undefined, undefined, undefined, undefined];

const STATUS: Record<PaymentStatus, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  COMPLETED: { label: "Completed", tone: "success" },
  PENDING_APPROVAL: { label: "Pending authorisation", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "neutral" },
  FAILED: { label: "Failed", tone: "danger" },
};

const ACTION_LABEL: Record<PaymentAction, string> = { RECEIPT: "Receipt", APPROVE: "Approve", RETRY: "Retry" };

/** "₦15,000,000.00": the currency's symbol where there's a short one, else "15,000,000.00 NGN". */
export function money(amount: string, currency: string) {
  const symbol = (() => {
    try {
      const part = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "narrowSymbol" })
        .formatToParts(0)
        .find((p) => p.type === "currency")?.value;
      return part && part !== currency ? part : null;
    } catch {
      return null;
    }
  })();
  return symbol ? `${symbol}${amountText(amount)}` : `${amountText(amount)} ${currency}`;
}

type Props = {
  rows: BeneficiaryPayment[];
  loading: boolean;
  filtered: boolean;
  onAction: (payment: BeneficiaryPayment, action: PaymentAction) => void;
};

/** A beneficiary's payments (Figma 16473:187869). */
export default function BeneficiaryPaymentsTable({ rows, loading, filtered, onAction }: Props) {
  const tableRows = rows.map((p) => {
    const at = dayjs(p.createdAt);
    const status = STATUS[p.status] ?? { label: p.status, tone: "neutral" as const };
    return (
      <TableTr key={p.id}>
        <TableTd>
          <span className={styles.when}>
            <span>{at.format("DD-MM-YYYY")}</span>
            <small>{at.format("h:mmA")}</small>
          </span>
        </TableTd>
        <TableTd>{p.reference}</TableTd>
        <TableTd>
          <span className={styles.amount}>
            <span className={styles.flags} aria-hidden="true">
              <CountryFlag code={currencyFlagCode(p.sourceCurrency)} size={24} round />
              <CountryFlag code={currencyFlagCode(p.currency)} size={24} round />
            </span>
            <span className={styles.amountText}>
              <strong>{money(p.amount, p.currency)}</strong>
              <small>From {money(p.sourceAmount, p.sourceCurrency)}</small>
            </span>
          </span>
        </TableTd>
        <TableTd>
          <span className={styles.badge} data-tone={status.tone}>
            {status.label}
          </span>
        </TableTd>
        <TableTd>
          {p.actions.map((a) => (
            <button
              key={a}
              type="button"
              className={`${styles.rowAction} ${listStyles.focusRing}`}
              onClick={() => onAction(p, a)}
              aria-label={`${ACTION_LABEL[a]} for ${p.reference}`}
            >
              {a === "RECEIPT" && <Image src={downloadIcon} alt="" width={20} height={20} />}
              {ACTION_LABEL[a]}
            </button>
          ))}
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
        className={listStyles.table}
        verticalSpacing={0}
      />
      <EmptyTable
        rows={tableRows}
        loading={loading}
        title={filtered ? "No payments match" : "No payments yet"}
        text={filtered ? "Try another reference or a longer period." : "Payments to this beneficiary will show here."}
      />
    </>
  );
}
