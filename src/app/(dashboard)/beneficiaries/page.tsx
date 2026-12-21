"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { Flex, Modal, Select, Text } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { useDebouncedValue } from "@mantine/hooks";
import { IconCalendarMonth, IconX } from "@tabler/icons-react";
import dayjs from "dayjs";
import { PrimaryBtn } from "@/ui/components/Buttons";
import { SelectInputWithInsideLabel } from "@/ui/components/InputWithLabel";

import PaginationComponent from "@/ui/components/Pagination/UserPagination";
import ModalComponent from "@/ui/components/Modal";
import useNotification from "@/lib/hooks/notification";
import { handleBeneficiariesCsvDownload, parseError } from "@/lib/actions/auth";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { deleteSavedBeneficiary, fetchSavedBeneficiaries } from "@/lib/api/beneficiaries";
import { savedCurrency, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import AddBeneficiaryModal from "@/components/beneficiaries/AddBeneficiaryModal";
import { useBeneficiaryCurrencies } from "@/lib/hooks/beneficiaries/useBeneficiaryCurrencies";
import BeneficiaryDrawer from "@/components/beneficiaries/BeneficiaryDrawer";

import styles from "@/components/beneficiaries/styles/list.module.scss";
import { exportBeneficiaries } from "@/lib/api/beneficiaries";
import BeneficiariesTable from "@/components/beneficiaries/tables/BeneficiariesTable";
import exportIcon from "@/assets/icons/beneficiaries/export.svg";
import searchIcon from "@/assets/icons/beneficiaries/search.svg";
import chevronDown from "@/assets/icons/beneficiaries/chevron-down.svg";

// "All" in each dropdown means no filter
const ALL = "ALL";
const TYPE_OPTIONS = [
  { value: ALL, label: "All Types" },
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "COMPANY", label: "Business" },
];

/** "Dropdown - Standard" (Figma 16422:247996): a 48px select with the design's chevron. */
function Dropdown(props: React.ComponentProps<typeof Select>) {
  return (
    <Select
      allowDeselect={false}
      withCheckIcon={false}
      comboboxProps={{ offset: 4 }}
      classNames={{ input: styles.dropdownInput, section: styles.dropdownChevron }}
      rightSection={<Image src={chevronDown} alt="" width={24} height={24} />}
      rightSectionPointerEvents="none"
      {...props}
    />
  );
}

function Beneficiaries() {
  const searchParams = useSearchParams();
  const { handleSuccess, handleError, handleInfo } = useNotification();
  // the "receive" currencies from /send-money/currencies
  const currencyList = useBeneficiaryCurrencies();

  // ?currency=GBP opens the page filtered on it
  const urlCurrency = searchParams.get("currency")?.toUpperCase() ?? null;

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 400);
  const [currency, setCurrency] = useState<string | null>(urlCurrency);
  const [type, setType] = useState<"INDIVIDUAL" | "COMPANY" | null>(null);
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const pageSize = Number(limit ?? 10);

  // GET /beneficiaries with the search, filters and page
  const [rows, setRows] = useState<SavedBeneficiary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const request = useRef(0);

  useEffect(() => {
    const id = ++request.current;
    setLoading(true);
    fetchSavedBeneficiaries({
      currency,
      type,
      sort: "desc",
      search: debouncedSearch,
      page: active,
      limit: pageSize,
    })
      .then((res) => {
        if (id !== request.current) return;
        setRows(res.items);
        setTotal(res.total);
      })
      .catch((err) => {
        if (id !== request.current) return;
        setRows([]);
        setTotal(0);
        handleError("Couldn't load your beneficiaries", parseError(err));
      })
      .finally(() => id === request.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handleError is a new function each render
  }, [currency, type, debouncedSearch, active, pageSize, reload]);

  const revalidate = () => setReload((n) => n + 1);

  // a new search starts from page 1
  useEffect(() => setActive(1), [debouncedSearch]);

  // Add / view / delete
  const [addOpen, setAddOpen] = useState(false);
  const [viewing, setViewing] = useState<SavedBeneficiary | null>(null);
  const [toDelete, setToDelete] = useState<SavedBeneficiary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteSavedBeneficiary(toDelete.id);
      handleSuccess("Beneficiary deleted", `${savedName(toDelete)} was removed from your beneficiaries.`);
      if (viewing?.id === toDelete.id) setViewing(null);
      setToDelete(null);
      // the last row of a page: go back one
      if (rows.length === 1 && active > 1) setActive(active - 1);
      else revalidate();
    } catch (err) {
      handleError("Couldn't delete the beneficiary", parseError(err));
    } finally {
      setDeleting(false);
    }
  };

  // Export: GET /beneficiaries/export?date=&endDate=&currency= → CSV
  const [exportOpen, setExportOpen] = useState(false);
  const [exportCurrency, setExportCurrency] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [exporting, setExporting] = useState(false);

  const openExport = () => {
    setExportCurrency(currency ?? currencyList.codes[0] ?? null);
    setDateRange([null, null]);
    setExportOpen(true);
  };

  const runExport = async () => {
    if (!exportCurrency) return handleInfo("Export beneficiaries", "Choose a currency");
    if (!dateRange[0] || !dateRange[1]) return handleInfo("Export beneficiaries", "Choose a date range");
    setExporting(true);
    try {
      const { data } = await exportBeneficiaries({
        params: {
          date: dayjs(dateRange[0]).format("YYYY-MM-DD"),
          endDate: dayjs(dateRange[1]).format("YYYY-MM-DD"),
          currency: exportCurrency,
        },
      });
      if (!data?.data?.length) {
        handleInfo("Export beneficiaries", "No beneficiaries were added in those dates");
        return;
      }
      await handleBeneficiariesCsvDownload(data.data, `beneficiaries_${exportCurrency}.csv`, exportCurrency);
      handleSuccess("Export beneficiaries", "Your file has downloaded");
      setExportOpen(false);
    } catch (err) {
      handleError("Couldn't export the beneficiaries", parseError(err));
    } finally {
      setExporting(false);
    }
  };

  const filtered = !!currency || !!type || !!debouncedSearch.trim();

  return (
    <div className={styles.page}>
      {/* Top Container (Figma 16422:247901) */}
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <h1>Beneficiaries</h1>
          <p>Everyone you pay. People are saved here after a payment to them succeeds.</p>
        </div>
        <div className={styles.topActions}>
          <button type="button" className={`${styles.exportBtn} ${styles.focusRing}`} onClick={openExport}>
            <Image src={exportIcon} alt="" width={24} height={24} />
            Export CSV
          </button>
          <button type="button" className={`${styles.addBtn} ${styles.focusRing}`} onClick={() => setAddOpen(true)}>
            Add new beneficiary
          </button>
        </div>
      </div>

      {/* Category tabs (16422:247982). Only "All" until the API has categories:
          Vendors / Partner / Failed and "New category" go here then. */}
      <div className={styles.tabs} role="tablist" aria-label="Beneficiary categories">
        <button type="button" role="tab" aria-selected className={`${styles.tab} ${styles.tabActive}`}>
          All
          <span className={styles.count}>{loading && !total ? "…" : total}</span>
        </button>
      </div>

      {/* Search and filters (16422:247993) */}
      <div className={styles.filters}>
        <label className={styles.search}>
          <Image src={searchIcon} alt="" width={20} height={20} />
          <input
            type="search"
            aria-label="Search beneficiaries"
            placeholder="Search name, bank or account"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          {search && (
            <button type="button" className={styles.searchClear} onClick={() => setSearch("")} aria-label="Clear search">
              <IconX size={14} />
            </button>
          )}
        </label>
        <Dropdown
          aria-label="Currency"
          data={[{ value: ALL, label: "All currencies" }, ...currencyList.options]}
          value={currency ?? ALL}
          onChange={(v) => {
            setCurrency(!v || v === ALL ? null : v);
            setActive(1);
          }}
          renderOption={(item) =>
            item.option.value === ALL ? item.option.label : currencyList.renderOption(item)
          }
        />
        <Dropdown
          aria-label="Type"
          data={TYPE_OPTIONS}
          value={type ?? ALL}
          onChange={(v) => {
            setType(!v || v === ALL ? null : (v as "INDIVIDUAL" | "COMPANY"));
            setActive(1);
          }}
        />
      </div>

      <div className={styles.tableWrap}>
        <BeneficiariesTable rows={rows} loading={loading} filtered={filtered} setViewing={setViewing} setToDelete={setToDelete} />
      </div>

      <PaginationComponent
        active={active}
        setActive={setActive}
        limit={limit}
        setLimit={(v) => {
          setLimit(v);
          setActive(1);
        }}
        total={Math.max(1, Math.ceil(total / pageSize))}
      />

      <AddBeneficiaryModal
        opened={addOpen}
        onClose={() => setAddOpen(false)}
        defaultCurrency={currency}
        onSaved={() => {
          setActive(1);
          revalidate();
        }}
      />

      <BeneficiaryDrawer beneficiary={viewing} onClose={() => setViewing(null)} onDelete={setToDelete} />

      <ModalComponent
        opened={!!toDelete}
        close={() => !deleting && setToDelete(null)}
        icon={<IconX color="#D92D20" />}
        color="#FEF3F2"
        title="Delete beneficiary"
        text={
          toDelete
            ? `${savedName(toDelete)} (${savedCurrency(toDelete)}) will be removed from your beneficiaries. This can't be undone.`
            : ""
        }
        customApproveMessage="Yes, delete"
        action={confirmDelete}
        processing={deleting}
        size={400}
        btnBg="#D92D20"
        btnColor="#fff"
      />

      <Modal
        opened={exportOpen}
        onClose={() => !exporting && setExportOpen(false)}
        centered
        size={440}
        radius={16}
        title="Export beneficiaries"
        styles={{ title: { fontSize: 18, fontWeight: 600, color: "#1D2939" } }}
      >
        <Flex direction="column" gap={16}>
          <SelectInputWithInsideLabel
            label="Currency"
            data={currencyList.options}
            renderOption={currencyList.renderOption}
            value={exportCurrency}
            onChange={setExportCurrency}
            allowDeselect={false}
          />
          <DatePickerInput
            placeholder="Date added: from – to"
            valueFormat="DD MMM YYYY"
            type="range"
            allowSingleDateInRange
            value={dateRange}
            onChange={(v: [Date | null, Date | null]) => setDateRange(v)}
            leftSection={<IconCalendarMonth size={18} />}
            numberOfColumns={2}
            clearable
            styles={{ input: { height: 48 } }}
          />
          <Text fz={12} c="var(--prune-text-gray-500)">The file is a CSV of the beneficiaries added in those dates.</Text>
          <PrimaryBtn text="Download CSV" action={runExport} loading={exporting} fullWidth h={44} fw={600} />
        </Flex>
      </Modal>
    </div>
  );
}

export default function BeneficiariesPage() {
  return (
    <Suspense>
      <Beneficiaries />
    </Suspense>
  );
}
