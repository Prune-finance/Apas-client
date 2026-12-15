"use client";

// Figma: Transactions (15791:300294). The design's own filter row is replaced
// by the shared Filter panel; everything else follows the design.

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Box, Loader, Skeleton, TableTd, TableTr, UnstyledButton } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { IconArrowRight, IconArrowUpRight, IconDownload, IconListTree, IconRefresh } from "@tabler/icons-react";
import dayjs from "dayjs";
import { SecondaryBtn } from "@/ui/components/Buttons";
import { SearchInput, SelectBox } from "@/ui/components/Inputs";
import Filter from "@/ui/components/Filter";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import PaginationComponent from "@/ui/components/Pagination";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { TransactionReceipt } from "@/ui/components/TransactionReceipt";
import { useAvailableCurrencies } from "@/lib/hooks/accounts";
import { exportUserAllTransactions, TransactionType, useUserAllTransactions } from "@/lib/hooks/transactions";
import { useReceipt } from "@/lib/hooks/receipt";
import { useReceiptDownload } from "@/lib/hooks/receipt-download";
import useNotification from "@/lib/hooks/notification";
import { parseError } from "@/lib/actions/auth";
import Transaction from "@/lib/store/transaction";
import { TransactionDrawer } from "@/components/transactions/drawer";
import { STATUS, STATUS_API, STATUS_FILTER_OPTIONS, STATUS_PILLS, StatusKey } from "@/lib/data/transactions/status";
import { money, toRow } from "@/lib/data/transactions/transactionRow";
import { useTransactionCounts } from "@/lib/hooks/transactions/useTransactionCounts";
import styles from "@/components/transactions/styles/page.module.scss";

type Filters = { currency: string | null; status: string | null; createdAt: [Date | null, Date | null] };
const emptyFilters: Filters = { currency: null, status: null, createdAt: [null, null] };

const TABLE_HEAD = ["Beneficiary", "Date", "Amount", "Status", "Receipt"];
const COLUMN_WIDTHS = ["30%", "18%", "26%", "16%", "10%"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "—";

function Transactions() {
  const searchParams = useSearchParams();
  const { handleError } = useNotification();
  const { currencies } = useAvailableCurrencies();

  // ?currency=EUR (links from the dashboard) opens the page filtered on it
  const urlCurrency = searchParams.get("currency")?.toUpperCase() || null;
  const start: Filters = { ...emptyFilters, currency: urlCurrency };

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 500);
  const [filtersOpened, { toggle: toggleFilters }] = useDisclosure(false);
  const filterForm = useForm<Filters>({ initialValues: start });
  const [applied, setApplied] = useState<Filters>(start);
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const [reload, setReload] = useState(0);

  const [from, to] = applied.createdAt;
  const activeFilterCount = [applied.currency, applied.status, from || to].filter(Boolean).length;

  const queryParams = {
    currencyCode: applied.currency ?? undefined,
    status: applied.status ? STATUS_API[applied.status as StatusKey] ?? applied.status : undefined,
    date: from ? dayjs(from).format("YYYY-MM-DD") : undefined,
    endDate: to ? dayjs(to).format("YYYY-MM-DD") : undefined,
    search: debouncedSearch.trim() || undefined,
    page: active,
    limit: Number(limit ?? 10),
  };

  const { transactions, loading, meta, revalidate } = useUserAllTransactions(queryParams);
  const { counts, loading: countsLoading } = useTransactionCounts({ currencyCode: applied.currency }, reload);
  const refresh = () => {
    revalidate();
    setReload((n) => n + 1);
  };

  // a new search starts from page 1
  useEffect(() => setActive(1), [debouncedSearch]);

  const apply = (next: Filters) => {
    filterForm.setValues(next);
    setApplied(next);
    setActive(1);
  };
  const setStatus = (status: string | null) => apply({ ...applied, status });

  // Row → the transaction drawer (same as before)
  const { opened, close, data, open, setData } = Transaction();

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

  const [exporting, setExporting] = useState(false);
  const exportCsv = async () => {
    setExporting(true);
    try {
      await exportUserAllTransactions({ ...queryParams, page: undefined, limit: undefined });
    } catch (err) {
      handleError("Couldn't export the transactions", parseError(err));
    } finally {
      setExporting(false);
    }
  };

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

  const cards: { label: string; value?: number; note: string; attention?: boolean }[] = [
    { label: "All transactions", value: counts?.all, note: `This month: ${counts?.thisMonth ?? 0}` },
    { label: "Pending", value: counts?.PENDING, note: "Needs authorisation" },
    { label: "Processing", value: counts?.PROCESSING, note: "In progress" },
    {
      label: "Needs attention",
      value: counts?.needsAttention,
      note: "Failed · Rejected · Returned",
      attention: true,
    },
  ];

  const filtered = activeFilterCount > 0 || !!debouncedSearch.trim();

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
            {countsLoading && !counts ? (
              <Skeleton h={29} w={56} />
            ) : (
              <span className={styles.cardValue}>{(c.value ?? 0).toLocaleString()}</span>
            )}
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
            aria-selected={!applied.status}
            className={styles.pill}
            data-active={!applied.status || undefined}
            onClick={() => setStatus(null)}
          >
            All <span className={styles.pillCount}>{counts?.all ?? "–"}</span>
          </button>
          {STATUS_PILLS.map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={applied.status === s}
              className={styles.pill}
              data-active={applied.status === s || undefined}
              onClick={() => setStatus(applied.status === s ? null : s)}
            >
              {STATUS[s].label} <span className={styles.pillCount}>{counts?.[s] ?? "–"}</span>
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
            aria-controls="transactions-filter-panel"
          />
          <SecondaryBtn text="Refresh" icon={IconRefresh} fw={600} fz={12} action={refresh} loading={loading} />
          {activeFilterCount > 0 && (
            <button type="button" className={styles.clearBtn} onClick={() => apply(emptyFilters)}>
              Clear Filter
            </button>
          )}
        </div>
      </div>

      <Box id="transactions-filter-panel">
        <Filter<Filters>
          opened={filtersOpened}
          toggle={toggleFilters}
          form={filterForm}
          customStatusOption={STATUS_FILTER_OPTIONS}
          onApply={(values) => {
            setApplied(values);
            setActive(1);
          }}
          onClear={() => {
            setApplied(emptyFilters);
            setActive(1);
          }}
        >
          <SelectBox
            placeholder="Currency"
            data={currencies.map((c) => ({ value: c, label: c }))}
            renderOption={({ option }) => (
              <span className={styles.option}>
                <CountryFlag code={currencyFlagCode(option.value)} size={16} round />
                {option.label}
              </span>
            )}
            clearable
            searchable
            {...filterForm.getInputProps("currency")}
          />
        </Filter>
      </Box>

      <div className={styles.tableWrap}>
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
      </div>

      <div className={styles.pagination}>
        <PaginationComponent
          total={Math.max(1, Math.ceil((meta?.total ?? 0) / Number(limit ?? 10)))}
          active={active}
          setActive={setActive}
          limit={limit}
          setLimit={(v) => {
            setLimit(v);
            setActive(1);
          }}
        />
      </div>

      <TransactionDrawer
        opened={opened}
        close={close}
        selectedRequest={data}
        currency={data?.currencyType ?? applied.currency ?? "EUR"}
      />

      {/* the receipt being downloaded, off-screen */}
      {receiptFor && (
        <Box pos="absolute" left={-9999} top={0} w="45vw" aria-hidden="true">
          <TransactionReceipt
            amount={receiptFor.amount ?? 0}
            amountType={receiptFor.type === "DEBIT" ? "Amount Sent" : "Amount Received"}
            details={receiptDetails}
            receiptRef={receiptRef}
            currencyType={receiptFor.currencyType ?? applied.currency ?? "EUR"}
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
