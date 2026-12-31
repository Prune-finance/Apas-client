"use client";

// Figma: Transactions (15791:300294). The design's own filter row is replaced
// by the shared Filter panel; everything else follows the design.

import { Suspense, useEffect, useRef, useState } from "react";
import { Box, Loader } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { useRouter, useSearchParams } from "next/navigation";
import { IconArrowUpRight, IconListTree, IconRefresh } from "@tabler/icons-react";
import dayjs from "dayjs";
import { SecondaryBtn } from "@/ui/components/Buttons";
import { SearchInput } from "@/ui/components/Inputs";

import PaginationComponent from "@/ui/components/Pagination/UserPagination";
import { TransactionReceipt } from "@/ui/components/TransactionReceipt";
import { TransactionType } from "@/lib/hooks/transactions";
import { useReceipt } from "@/lib/hooks/receipt";
import { useReceiptDownload } from "@/lib/hooks/receipt-download";
import useNotification from "@/lib/hooks/notification";
import { apiErrorMessage } from "@/lib/api/errors";
import { fetchTransfers } from "@/lib/api/send-money";
import { downloadTransfersCsv, TRANSFER_PILLS, TransferPill } from "@/lib/data/transactions/transfers";
import type { Transfer } from "@/lib/data/send-money/types";

import { useTransfers } from "@/lib/hooks/transactions/useTransfers";
import { useTransferSummary } from "@/lib/hooks/transactions/useTransferSummary";
import styles from "@/components/transactions/styles/page.module.scss";
import TransactionsTable from "@/components/transactions/tables/TransactionsTable";
import DiscardDraftModal from "@/components/transactions/DiscardDraftModal";
import TransactionsFilter, {
  emptyTransferFilters,
  FILTER_PANEL_ID,
  TransferFilters,
} from "@/components/transactions/forms/TransactionsFilter";

type Pill = TransferPill;

const day = (d: Date | null) => (d ? dayjs(d).format("YYYY-MM-DD") : undefined);

function Transactions() {
  const { handleError } = useNotification();
  const searchParams = useSearchParams();

  const [pill, setPill] = useState<Pill | null>(null);
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");

  // Search, and the Filter panel's currency and dates (?currency=EUR from the dashboard starts filtered on it)
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 500);
  const start: TransferFilters = { ...emptyTransferFilters, currency: searchParams.get("currency")?.toUpperCase() || null };
  const [filtersOpened, { toggle: toggleFilters }] = useDisclosure(false);
  const filterForm = useForm<TransferFilters>({ initialValues: start });
  const [applied, setApplied] = useState<TransferFilters>(start);
  const [from, to] = applied.createdAt;
  const activeFilterCount = [applied.currency, from || to].filter(Boolean).length;
  const applyFilters = (next: TransferFilters) => {
    filterForm.setValues(next);
    setApplied(next);
    setActive(1);
  };
  // a new search starts from page 1
  useEffect(() => setActive(1), [debouncedSearch]);

  // The table: GET /send-money/transfers?group= for the selected tab, with the filters, a page at a time
  const listFilters = {
    group: pill ?? undefined,
    search: debouncedSearch.trim() || undefined,
    currency: applied.currency ?? undefined,
    from: day(from),
    to: day(to),
  };
  const { transactions, pages, loading, error, revalidate } = useTransfers({ ...listFilters, page: active, limit: Number(limit ?? 10) });
  // The cards and tabs: GET /send-money/transfers/summary, on arrival and on Refresh
  const [summaryKey, setSummaryKey] = useState(0);
  const summary = useTransferSummary(summaryKey);
  const refresh = () => {
    revalidate();
    setSummaryKey((n) => n + 1);
  };

  // a draft's delete: DELETE /send-money/transfers/:id, then the list and counts again
  const [toDiscard, setToDiscard] = useState<TransactionType | null>(null);

  // each pill calls the list with its group, from page 1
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

  // Export CSV: every transfer for the selected tab and filters, 100 a page
  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      const all: Transfer[] = [];
      for (let page = 1; page <= 50; page++) {
        const { transfers, total } = await fetchTransfers({ ...listFilters, page, limit: 100 });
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
    { label: "All transactions", value: summary?.all, note: `This month: ${summary?.thisMonth ?? 0}` },
    { label: "Pending", value: summary?.pending, note: "Awaiting payment" },
    { label: "Processing", value: summary?.processing, note: "In progress" },
    { label: "Completed", value: summary?.completed, note: "Receipts ready" },
    // "Needs attention" is the failed number
    { label: "Needs attention", value: summary?.failed, note: "Failed transfers", attention: true },
  ];

  const filtered = !!pill || activeFilterCount > 0 || !!listFilters.search;

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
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

      {/* Status pills + Export CSV */}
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
            All <span className={styles.pillCount}>{summary?.all ?? 0}</span>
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
              {p.label} <span className={styles.pillCount}>{summary?.[p.summary] ?? 0}</span>
            </button>
          ))}
        </div>
        <button type="button" className={styles.exportBtn} onClick={exportCsv} disabled={exporting}>
          {exporting ? <Loader size={18} color="#344054" /> : <IconArrowUpRight size={22} stroke={1.75} />}
          Export CSV
        </button>
      </div>

      {/* Search + the shared Filter panel */}
      <div className={styles.toolbar}>
        <SearchInput aria-label="Search transactions" placeholder="Search" search={search} setSearch={setSearch} />
        <div className={styles.toolbarActions}>
          <SecondaryBtn
            text="Filter"
            action={toggleFilters}
            icon={IconListTree}
            indicator={activeFilterCount}
            fw={600}
            fz={12}
            aria-expanded={filtersOpened}
            aria-controls={FILTER_PANEL_ID}
          />
          <SecondaryBtn text="Refresh" icon={IconRefresh} fw={600} fz={12} action={refresh} loading={loading} />
          {activeFilterCount > 0 && (
            <button type="button" className={styles.clearBtn} onClick={() => applyFilters(emptyTransferFilters)}>
              Clear Filter
            </button>
          )}
        </div>
      </div>

      <TransactionsFilter
        opened={filtersOpened}
        toggle={toggleFilters}
        form={filterForm}
        onApply={(values) => {
          setApplied(values);
          setActive(1);
        }}
        onClear={() => {
          setApplied(emptyTransferFilters);
          setActive(1);
        }}
      />

      {error && !loading && <p className={styles.loadError} role="alert">{error}</p>}

      <div className={styles.tableWrap}>
        <TransactionsTable transactions={transactions} loading={loading} filtered={filtered} setData={openTransfer} open={() => undefined} receiptFor={receiptFor} setReceiptFor={setReceiptFor} onDiscard={setToDiscard} />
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
      <DiscardDraftModal
        draft={toDiscard && { id: toDiscard.id, reference: toDiscard.reference || "This draft" }}
        onClose={() => setToDiscard(null)}
        onDiscarded={() => {
          setToDiscard(null);
          refresh();
        }}
      />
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
