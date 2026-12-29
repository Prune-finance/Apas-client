"use client";

// Figma: Transactions (15791:300294). The design's own filter row is replaced
// by the shared Filter panel; everything else follows the design.

import { Suspense, useEffect, useRef, useState } from "react";
import { Box, Loader } from "@mantine/core";
import { useRouter } from "next/navigation";
import { IconArrowUpRight, IconRefresh } from "@tabler/icons-react";
import dayjs from "dayjs";
import { SecondaryBtn } from "@/ui/components/Buttons";

import PaginationComponent from "@/ui/components/Pagination/UserPagination";
import { TransactionReceipt } from "@/ui/components/TransactionReceipt";
import { TransactionType } from "@/lib/hooks/transactions";
import { useReceipt } from "@/lib/hooks/receipt";
import { useReceiptDownload } from "@/lib/hooks/receipt-download";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { fetchTransfers } from "@/lib/api/send-money";
import { ATTENTION_STATUSES, downloadTransfersCsv, TRANSFER_PILLS, TransferPill } from "@/lib/data/transactions/transfers";
import type { Transfer } from "@/lib/data/send-money/types";

import { useTransfers } from "@/lib/hooks/transactions/useTransfers";
import { useTransferCounts } from "@/lib/hooks/transactions/useTransferCounts";
import styles from "@/components/transactions/styles/page.module.scss";
import TransactionsTable from "@/components/transactions/tables/TransactionsTable";

type Pill = TransferPill;

// every status the cards and tabs count: the tabs' own, and the "Needs attention" ones
const COUNTED = Array.from(new Set([...TRANSFER_PILLS.map((p) => p.status), ...ATTENTION_STATUSES]));

// GET /send-money/transfers takes a status, page and limit only, so the
// search box and the Filter panel (currency, dates) are off until it does.
function Transactions() {
  const { handleError } = useNotification();

  const [pill, setPill] = useState<Pill | null>(null);
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");

  // The table: the selected tab's list (GET /send-money/transfers?status=, a page at a time)
  const status = pill ? TRANSFER_PILLS.find((p) => p.key === pill)?.status : undefined;
  const { transactions, pages, loading, error, revalidate } = useTransfers({ status, page: active, limit: Number(limit ?? 10) });
  // The cards and tabs: every status's count, all loaded on arrival and on Refresh
  const [countsKey, setCountsKey] = useState(0);
  const { counts, thisMonth } = useTransferCounts(COUNTED, countsKey);
  const refresh = () => {
    revalidate();
    setCountsKey((n) => n + 1);
  };
  const attention = ATTENTION_STATUSES.some((s) => counts[s] != null)
    ? ATTENTION_STATUSES.reduce((sum, s) => sum + (counts[s] ?? 0), 0)
    : undefined;

  // each pill calls the list with its status, from page 1
  const setStatus = (next: Pill | null) => {
    setPill(next);
    setActive(1);
  };

  // Row → its details page (GET /send-money/transfers/:id)
  const router = useRouter();
  const openTransfer = (t: TransactionType) => router.push(`/transactions/transfers/${t.id}`);

  // Receipt: drawn off-screen for the row, then saved as a PDF
  const [receiptFor, setReceiptFor] = useState<TransactionType | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const { downloadReceipt } = useReceiptDownload(receiptRef);
  const { details: receiptDetails } = useReceipt({ selectedRequest: receiptFor, senderAccount: null });
  useEffect(() => {
    if (!receiptFor) return;
    // wait a frame so the receipt is on the page before it's captured
    const frame = requestAnimationFrame(() => {
      downloadReceipt().finally(() => setReceiptFor(null));
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per receipt asked for
  }, [receiptFor]);

  // Export CSV: every transfer for the selected pill, 100 a page
  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const all: Transfer[] = [];
      for (let page = 1; page <= 50; page++) {
        const { transfers, total } = await fetchTransfers({ status, page, limit: 100 });
        all.push(...transfers);
        if (transfers.length < 100 || (total != null && all.length >= total)) break;
      }
      downloadTransfersCsv(all, `transactions-${pill?.toLowerCase() ?? "all"}-${dayjs().format("YYYY-MM-DD")}.csv`);
    } catch (err) {
      handleError("Couldn't export the transactions", apiErrorMessage(err, "Please try again."));
    } finally {
      setExporting(false);
    }
  };

  // Figma: All, Pending, Processing, Completed, Needs attention
  const cards: { label: string; value?: number | null; note: string; attention?: boolean }[] = [
    { label: "All transactions", value: counts.ALL, note: `This month: ${thisMonth ?? 0}` },
    { label: "Pending", value: counts.AWAITING_PAYMENT, note: "Awaiting payment" },
    { label: "Processing", value: counts.PROCESSING, note: "In progress" },
    { label: "Completed", value: counts.COMPLETED, note: "Receipts ready" },
    { label: "Needs attention", value: attention, note: "Failed · Action required · Expired", attention: true },
  ];

  const filtered = !!pill;

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <span className={styles.crumb}>Transactions</span>
        <h1 className={styles.title}>Transactions</h1>
      </div>

      {/* Overview cards */}
      <div className={styles.cards}>
        {cards.map((c) => (
          <div key={c.label} className={styles.card} data-attention={c.attention || undefined}>
            <span className={styles.cardLabel}>{c.label}</span>
            <span className={styles.cardValue}>{(c.value ?? 0).toLocaleString()}</span>
            <span className={styles.cardLabel}>{c.note}</span>
          </div>
        ))}
      </div>

      {/* Status pills + Refresh and Export CSV (search and Filter return when the endpoint takes them) */}
      <div className={styles.pillRow}>
        <div className={styles.pills} role="tablist" aria-label="Status">
          <button
            type="button"
            role="tab"
            aria-selected={!pill}
            className={styles.pill}
            data-active={!pill || undefined}
            onClick={() => setStatus(null)}
          >
            All <span className={styles.pillCount}>{counts.ALL ?? 0}</span>
          </button>
          {TRANSFER_PILLS.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={pill === p.key}
              className={styles.pill}
              data-active={pill === p.key || undefined}
              onClick={() => setStatus(pill === p.key ? null : p.key)}
            >
              {p.label} <span className={styles.pillCount}>{counts[p.status] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className={styles.toolbarActions}>
          <SecondaryBtn text="Refresh" icon={IconRefresh} fw={600} fz={12} action={refresh} loading={loading} />
          <button type="button" className={styles.exportBtn} onClick={exportCsv} disabled={exporting}>
            {exporting ? <Loader size={18} color="#344054" /> : <IconArrowUpRight size={22} stroke={1.75} />}
            Export CSV
          </button>
        </div>
      </div>

      {error && !loading && <p className={styles.loadError} role="alert">{error}</p>}

      <div className={styles.tableWrap}>
        <TransactionsTable transactions={transactions} loading={loading} filtered={filtered} setData={openTransfer} open={() => undefined} receiptFor={receiptFor} setReceiptFor={setReceiptFor} />
      </div>

      <div className={styles.pagination}>
        <PaginationComponent
          total={pages}
          active={active}
          setActive={setActive}
          limit={limit}
          setLimit={(v) => {
            setLimit(v);
            setActive(1);
          }}
        />
      </div>


      {/* the receipt being downloaded, off-screen */}
      {receiptFor && (
        <Box pos="absolute" left={-9999} top={0} w="45vw" aria-hidden="true">
          <TransactionReceipt
            amount={receiptFor.amount ?? 0}
            amountType={receiptFor.type === "DEBIT" ? "Amount Sent" : "Amount Received"}
            details={receiptDetails}
            receiptRef={receiptRef}
            currencyType={receiptFor.currencyType ?? "EUR"}
          />
        </Box>
      )}
    </main>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense>
      <Transactions />
    </Suspense>
  );
}
