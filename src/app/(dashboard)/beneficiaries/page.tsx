"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ActionIcon, Box, Flex, Group, Menu, Modal, TableTd, TableTr, Text, Title, UnstyledButton } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import {
  IconCalendarMonth,
  IconCircleArrowDown,
  IconDotsVertical,
  IconListTree,
  IconPlus,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { SearchInput, SelectBox } from "@/ui/components/Inputs";
import { SelectInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import Filter from "@/ui/components/Filter";
import { TableComponent } from "@/ui/components/Table";
import EmptyTable from "@/ui/components/EmptyTable";
import PaginationComponent from "@/ui/components/Pagination";
import ModalComponent from "@/ui/components/Modal";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import useNotification from "@/lib/hooks/notification";
import { handleBeneficiariesCsvDownload, parseError } from "@/lib/actions/auth";
import { SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import { deleteSavedBeneficiary, fetchSavedBeneficiaries } from "@/lib/api/beneficiaries";
import { savedAccountLine, savedInitials, savedName } from "@/lib/data/beneficiaries/savedBeneficiary";
import AddBeneficiaryModal from "@/components/beneficiaries/AddBeneficiaryModal";
import { useBeneficiaryCurrencies } from "@/lib/hooks/beneficiaries/useBeneficiaryCurrencies";
import BeneficiaryDrawer from "@/components/beneficiaries/BeneficiaryDrawer";
import { StatusBadge } from "@/components/beneficiaries/StatusBadge";
import styles from "@/components/beneficiaries/styles/styles.module.scss";
import { exportBeneficiaries } from "@/lib/api/beneficiaries";

type Filters = { currency: string | null; type: string | null; order: string | null };
const emptyFilters: Filters = { currency: null, type: null, order: null };

const ORDER_OPTIONS = [
  { value: "desc", label: "Newest first" },
  { value: "asc", label: "Oldest first" },
  { value: "favourites", label: "Favourites first" },
];

const TABLE_HEAD = ["Beneficiary", "Type", "Account details", "Currency", "Status", "Date added", "Actions"];
const COLUMN_WIDTHS = ["26%", "11%", "23%", "10%", "13%", "11%", "6%"];

function Beneficiaries() {
  const searchParams = useSearchParams();
  const { handleSuccess, handleError, handleInfo } = useNotification();
  // the "receive" currencies from /send-money/currencies
  const currencyList = useBeneficiaryCurrencies();

  // ?currency=GBP opens the page filtered on it
  const urlCurrency = searchParams.get("currency")?.toUpperCase() ?? null;
  const startFilters: Filters = {
    ...emptyFilters,
    currency: urlCurrency,
  };

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 400);
  const [filtersOpened, { toggle: toggleFilters }] = useDisclosure(false);
  const [applied, setApplied] = useState<Filters>(startFilters);
  const filterForm = useForm<Filters>({ initialValues: startFilters });
  const activeFilterCount = Object.values(applied).filter(Boolean).length;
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
      currency: applied.currency,
      type: (applied.type as "INDIVIDUAL" | "COMPANY" | null) ?? null,
      isFavourite: applied.order === "favourites",
      sort: applied.order === "asc" ? "asc" : "desc",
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
  }, [applied, debouncedSearch, active, pageSize, reload]);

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
    setExportCurrency(applied.currency ?? currencyList.codes[0] ?? null);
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

  const tableRows = rows.map((b) => {
    const currency = b.Currency?.symbol ?? "";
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
          <span className={styles.ellipsis}>{savedAccountLine(b) || "—"}</span>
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

  const filtered = activeFilterCount > 0 || !!debouncedSearch.trim();

  return (
    <Box className={styles.page}>
      <Flex justify="space-between" align="flex-start" gap={16} wrap="wrap">
        <Box>
          <Title order={2} fw={700}>Beneficiaries</Title>
          <Text fz={14} c="var(--prune-text-gray-500)" mt={4}>
            The people and companies you pay. Add them once and pick them when you send money.
          </Text>
        </Box>
        <PrimaryBtn text="Add Beneficiary" icon={IconPlus} action={() => setAddOpen(true)} fw={600} fz={14} />
      </Flex>

      <Box className={styles.compactInputs}>
        <Flex mt={32} gap={12} align="center" justify="space-between" wrap="wrap">
          <SearchInput
            aria-label="Search beneficiaries"
            placeholder="Search name, alias or account number"
            search={search}
            setSearch={setSearch}
          />
          <Group gap={12}>
            <SecondaryBtn
              text="Filter"
              action={toggleFilters}
              icon={IconListTree}
              indicator={activeFilterCount}
              fw={600}
              fz={12}
              aria-expanded={filtersOpened}
              aria-controls="beneficiary-filter-panel"
            />
            <SecondaryBtn text="Refresh" icon={IconRefresh} fw={600} fz={12} action={revalidate} loading={loading} />
            <SecondaryBtn text="Export" icon={IconCircleArrowDown} fw={600} fz={12} action={openExport} />
          </Group>
        </Flex>

        {/* the filters in use, each removable */}
        {activeFilterCount > 0 && (
          <Group gap={8} mt={16}>
            {applied.currency && (
              <FilterChip
                label={
                  <>
                    <CountryFlag code={currencyList.flagCode(applied.currency)} size={14} round />
                    {applied.currency}
                  </>
                }
                onRemove={() => {
                  const next = { ...applied, currency: null };
                  filterForm.setValues(next);
                  setApplied(next);
                  setActive(1);
                }}
              />
            )}
            {applied.type && (
              <FilterChip
                label={applied.type === "COMPANY" ? "Company" : "Individual"}
                onRemove={() => {
                  const next = { ...applied, type: null };
                  filterForm.setValues(next);
                  setApplied(next);
                  setActive(1);
                }}
              />
            )}
            {applied.order && (
              <FilterChip
                label={ORDER_OPTIONS.find((o) => o.value === applied.order)?.label ?? applied.order}
                onRemove={() => {
                  const next = { ...applied, order: null };
                  filterForm.setValues(next);
                  setApplied(next);
                  setActive(1);
                }}
              />
            )}
          </Group>
        )}

        <Box id="beneficiary-filter-panel">
          <Filter<Filters>
            opened={filtersOpened}
            toggle={toggleFilters}
            form={filterForm}
            noDate
            isStatus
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
              data={currencyList.options}
              renderOption={currencyList.renderOption}
              clearable
              {...filterForm.getInputProps("currency")}
            />
            <SelectBox
              placeholder="Type"
              data={[
                { value: "INDIVIDUAL", label: "Individual" },
                { value: "COMPANY", label: "Company" },
              ]}
              clearable
              {...filterForm.getInputProps("type")}
            />
            <SelectBox
              placeholder="Sort by"
              data={ORDER_OPTIONS}
              clearable
              {...filterForm.getInputProps("order")}
            />
          </Filter>
        </Box>
      </Box>

      <Box mt={24} className={styles.tableWrap}>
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
      </Box>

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
        defaultCurrency={applied.currency}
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
            ? `${savedName(toDelete)} (${toDelete.Currency?.symbol ?? ""}) will be removed from your beneficiaries. This can't be undone.`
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
    </Box>
  );
}

function FilterChip({ label, onRemove }: { label: React.ReactNode; onRemove: () => void }) {
  return (
    <span className={styles.chip}>
      {label}
      <button type="button" onClick={onRemove} aria-label="Remove filter">
        <IconX size={12} />
      </button>
    </span>
  );
}

export default function BeneficiariesPage() {
  return (
    <Suspense>
      <Beneficiaries />
    </Suspense>
  );
}
