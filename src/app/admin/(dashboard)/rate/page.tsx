"use client";

import { exportRatePairs, updateRatePairStatus } from "@/lib/api/rates";
import { useState } from "react";

import { Box, Flex, Group, SimpleGrid, Skeleton, Text, Title } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { IconArrowUpRight, IconFileText, IconListTree, IconPlus, IconRefresh } from "@tabler/icons-react";
import Filter from "@/ui/components/Filter";

import { PrimaryBtn, SecondaryBtn } from "@/ui/components/Buttons";
import { SearchInput, SelectBox } from "@/ui/components/Inputs";

import PaginationComponent from "@/ui/components/Pagination";

import useNotification from "@/lib/hooks/notification";
import { apiMessage, downloadExport, PairStatus, RatePairRow, useRatePairs, useRatesMeta } from "@/lib/hooks/rates";
import classes from "@/ui/section/rate/styles.module.scss";
import DisableRateModal from "@/ui/section/rate/Modals/DisableRateModal";
import EnablePairModal from "@/ui/section/rate/Modals/EnablePairModal";
import RateToast, { useRateToast } from "@/ui/section/rate/RateToast";
import SetRateDrawer from "@/ui/section/rate/Drawers/SetRateDrawer";
import ReviewChangeDrawer from "@/ui/section/rate/Drawers/ReviewChangeDrawer";
import AddPairModal from "@/ui/section/rate/Modals/AddPairModal";

import { Can, useAdminAccess } from "@/lib/hooks/privileges";
import CurrencyPairsTable, { statusColors, statusLabel } from "@/components/admin/rate/tables/CurrencyPairsTable";
type RateFilters = { status: string | null; base: string | null };
const emptyFilters: RateFilters = { status: null, base: null };

export default function RatePage() {
  const { handleSuccess, handleError } = useNotification();
  const ratesMeta = useRatesMeta();

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 500);
  const [filtersOpened, { toggle: toggleFilters }] = useDisclosure(false);
  const [appliedFilters, setAppliedFilters] = useState<RateFilters>(emptyFilters);
  const filterForm = useForm<RateFilters>({ initialValues: emptyFilters });
  const activeFilterCount = Object.values(appliedFilters).filter(Boolean).length;
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");

  const { pairs, meta, loading, revalidate } = useRatePairs({
    status: appliedFilters.status,
    base: appliedFilters.base,
    search: debouncedSearch.trim(),
    page: active,
    limit: Number(limit ?? 10),
  });

  const [addOpen, setAddOpen] = useState(false);
  const [rateTarget, setRateTarget] = useState<RatePairRow | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [disableTarget, setDisableTarget] = useState<RatePairRow | null>(null);
  const [enableTarget, setEnableTarget] = useState<RatePairRow | null>(null);
  const { toast, show: showToast, hide: hideToast } = useRateToast();
  const [toggling, setToggling] = useState<string | null>(null);
  const { can } = useAdminAccess();
  const [exporting, setExporting] = useState(false);

  // Row switch: both directions ask for a reason first
  const setEnabled = async (row: RatePairRow, enabled: boolean, reason?: string) => {
    setToggling(row.id);
    try {
      await updateRatePairStatus(row.id, { enabled, ...(reason ? { reason } : {}) });
      handleSuccess(enabled ? "Pair enabled" : "Pair disabled", `${row.code} is now ${enabled ? "enabled" : "disabled"}.`);
      setDisableTarget(null);
      setEnableTarget(null);
      revalidate();
    } catch (error) {
      handleError(`Could not ${enabled ? "enable" : "disable"} ${row.code}`, apiMessage(error));
    } finally {
      setToggling(null);
    }
  };
  const toggle = (row: RatePairRow) => (row.enabled ? setDisableTarget(row) : setEnableTarget(row));

  const exportFile = async () => {
    setExporting(true);
    try {
      const { data } = await exportRatePairs({
        params: Object.fromEntries(
          Object.entries({ ...appliedFilters, search: debouncedSearch.trim() }).filter(([, v]) => v)
        ),
      });
      if (data.data?.url) await downloadExport(data.data);
      else handleError("Nothing to export", data.message ?? "No pairs match the current filters.");
    } catch (error) {
      handleError("Export failed", apiMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const stats = meta?.stats;
  const summaries: [string, number | undefined][] = [
    ["Total pairs", stats?.totalPairs], ["Enabled", stats?.enabled],
    ["Disabled", stats?.disabled], ["Pending Approval", stats?.pendingApprovals],
  ];

  return (
    <Box className={classes.page}>
      {/* Same header as Eligibility Center */}
      <Flex justify="space-between" align="flex-start" gap={16} wrap="wrap">
        <Box>
          <Title order={2} fw={700}>
            Rates
          </Title>
          <Text fz={14} c="var(--prune-text-gray-500)" mt={4}>
            View and manage all currency pairs and their rates on the platform.
          </Text>
        </Box>
        <Group gap={10}>
          <Can do="rates.view-audit-log">
            <SecondaryBtn text="Audit Log" icon={IconFileText} link="/admin/rate/audit-log" fw={600} fz={14} />
          </Can>
          <Can do="rates.manage-pairs">
            <PrimaryBtn text="Add Pair" icon={IconPlus} action={() => setAddOpen(true)} fw={600} fz={14} />
          </Can>
        </Group>
      </Flex>

      <SimpleGrid cols={{ base: 1, xs: 2, lg: 4 }} spacing={16} mt={48}>
        {summaries.map(([label, count]) => <Box key={label} className={classes.card}>
          <Text fz={14} lh={1} c="var(--prune-text-gray-500)">{label}</Text>
          {/* Skeleton only while loading; no stats (failed request or none sent) shows 0 */}
          {loading && !stats ? <Skeleton h={28} w={48} mt={16} /> : <Text fz={24} fw={500} lh={1.2} mt={16}>{count ?? 0}</Text>}
        </Box>)}
      </SimpleGrid>

      <Box className={classes.compactInputs}>
        <Flex mt={32} gap={12} align="center" justify="space-between" wrap="wrap">
          <SearchInput aria-label="Search currency pairs" placeholder="Search e.g. GBP/NGN" search={search}
            onChange={event => { setSearch(event.currentTarget.value); setActive(1); }} />
          <Group gap={12}>
            <SecondaryBtn
              text="Filter"
              action={toggleFilters}
              icon={IconListTree}
              indicator={activeFilterCount}
              fw={600}
              fz={12}
              aria-expanded={filtersOpened}
              aria-controls="rate-filter-panel"
            />
            {/* Same Refresh button as the Transactions pages: reloads the table and stat cards */}
            <SecondaryBtn text="Refresh" icon={IconRefresh} fw={600} fz={12} action={revalidate} loading={loading} />
            {/* The server builds an .xlsx file */}
            <Can do="rates.export">
              <SecondaryBtn text="Export" icon={IconArrowUpRight} fz={12} action={exportFile} loading={exporting} />
            </Can>
          </Group>
        </Flex>
        <Box id="rate-filter-panel">
          <Filter<RateFilters>
            opened={filtersOpened}
            toggle={toggleFilters}
            form={filterForm}
            noDate
            stretch
            customStatusOption={(ratesMeta?.pairStatuses ?? (Object.keys(statusColors) as PairStatus[])).map(s => ({ value: s, label: statusLabel(s) }))}
            onApply={values => { setAppliedFilters(values); setActive(1); }}
            onClear={() => { setAppliedFilters(emptyFilters); setActive(1); }}
          >
            <SelectBox
              aria-label="Filter by base currency"
              placeholder="Base currency"
              data={(ratesMeta?.baseCurrencies ?? []).map(c => ({ value: c.code, label: `${c.code} — ${c.name}` }))}
              clearable
              searchable
              {...filterForm.getInputProps("base")}
            />
          </Filter>
        </Box>
      </Box>

      <Box mt={24} className={classes.tableWrap}>
        <CurrencyPairsTable pairs={pairs} loading={loading} can={can} toggle={toggle} toggling={toggling} setRateTarget={setRateTarget} setReviewId={setReviewId} />
      </Box>

      <PaginationComponent active={active} setActive={setActive} limit={limit} setLimit={setLimit}
        total={Math.max(1, meta?.totalPages ?? 1)} />

      {disableTarget && <DisableRateModal
        pair={{ code: disableTarget.code, statusLabel: statusLabel(disableTarget.status) }}
        processing={toggling === disableTarget.id}
        onClose={() => setDisableTarget(null)}
        onConfirm={reason => setEnabled(disableTarget, false, reason)}
      />}
      <AddPairModal opened={addOpen} onClose={() => setAddOpen(false)} meta={ratesMeta} onCreated={revalidate} />
      <EnablePairModal processing={!!enableTarget && toggling === enableTarget.id}
        pair={enableTarget && {
          code: enableTarget.code,
          statusLabel: statusLabel(enableTarget.status),
          hasLiveRate: enableTarget.rate?.status === "LIVE" || !!enableTarget.liveFinalRate,
        }}
        onClose={() => setEnableTarget(null)}
        onConfirm={reason => enableTarget && setEnabled(enableTarget, true, reason)} />
      <SetRateDrawer pair={rateTarget} onClose={() => setRateTarget(null)} onSubmitted={revalidate}
        notify={showToast} requiresApproval={ratesMeta?.makerCheckerEnabled ?? true} />
      <RateToast toast={toast} onClose={hideToast} />
      <ReviewChangeDrawer changeId={reviewId} onClose={() => setReviewId(null)} onReviewed={revalidate} />
    </Box>
  );
}
