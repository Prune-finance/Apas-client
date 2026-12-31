"use client";

import { useEffect, useState } from "react";
import { TabsPanel } from "@mantine/core";
import { useForm } from "@mantine/form";
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { IconListTree, IconRefresh } from "@tabler/icons-react";
import { SecondaryBtn } from "@/ui/components/Buttons";
import Filter from "@/ui/components/Filter";
import { SearchInput, SelectBox } from "@/ui/components/Inputs";
import PaginationComponent from "@/ui/components/Pagination";
import type { AdminTransfer, AdminTransferRow } from "@/lib/api/admin-send-money";
import {
  ADMIN_SOURCE_CURRENCIES,
  ADMIN_STAGES,
  ADMIN_TRANSFER_STATUSES,
  TransferAction,
} from "@/lib/data/admin/customerTransfers";
import { useAdminTransfer, useAdminTransfers } from "@/lib/hooks/admin/customerTransfers";
import CustomerTransfersTable from "@/components/admin/transactions/tables/CustomerTransfersTable";
import CustomerTransferDrawer from "@/components/admin/transactions/drawers/CustomerTransferDrawer";
import TransferActionModal from "@/components/admin/transactions/forms/TransferActionModal";
import styles from "@/components/admin/transactions/styles/customerTransfers.module.scss";

type Filters = { status: string | null; sourceCurrency: string | null; stage: string | null };
const EMPTY: Filters = { status: null, sourceCurrency: null, stage: null };

/**
 * Customer Transfers: every customer's send-money transfer
 * (GET /admin/send-money/transfers). Search is by reference; the Filter panel
 * has status, source currency and stage. A row opens its details in a drawer;
 * the row's menu and the drawer offer the actions its status allows.
 */
export function CustomerTransfers({ panelValue }: { panelValue: string }) {
  const [active, setActive] = useState(1);
  const [limit, setLimit] = useState<string | null>("10");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 500);
  const [opened, { toggle }] = useDisclosure(false);
  const form = useForm<Filters>({ initialValues: EMPTY });
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const activeFilterCount = [applied.status, applied.sourceCurrency, applied.stage].filter(Boolean).length;

  // a new search starts from page 1
  useEffect(() => setActive(1), [debouncedSearch]);

  const { transfers, pages, loading, error, revalidate } = useAdminTransfers({
    status: applied.status ?? undefined,
    sourceCurrency: applied.sourceCurrency ?? undefined,
    stage: applied.stage ?? undefined,
    reference: debouncedSearch.trim() || undefined,
    page: active,
    limit: Number(limit ?? 10),
  });

  // the drawer: GET /admin/send-money/transfers/:id for the row opened
  const [openId, setOpenId] = useState<string | null>(null);
  const details = useAdminTransfer(openId);

  // the action modal, from a row's menu or the drawer
  const [pending, setPending] = useState<{ action: TransferAction; transfer: AdminTransferRow | AdminTransfer } | null>(null);
  const done = (updated: AdminTransfer | undefined) => {
    if (updated && updated.id === openId) details.setTransfer(updated);
    revalidate();
  };

  const clear = () => {
    form.setValues(EMPTY);
    setApplied(EMPTY);
    setActive(1);
  };

  return (
    <TabsPanel value={panelValue}>
      <div className={styles.toolbar}>
        <SearchInput placeholder="Search by reference" aria-label="Search by reference" search={search} setSearch={setSearch} />
        <div className={styles.toolbarActions}>
          <SecondaryBtn text="Refresh" action={revalidate} icon={IconRefresh} loading={loading} />
          <SecondaryBtn text="Filter" action={toggle} icon={IconListTree} indicator={activeFilterCount} />
        </div>
      </div>

      <Filter<Filters>
        opened={opened}
        toggle={toggle}
        form={form}
        noDate
        customStatusOption={ADMIN_TRANSFER_STATUSES}
        onApply={(values) => {
          setApplied(values);
          setActive(1);
        }}
        onClear={clear}
      >
        <SelectBox
          placeholder="Source currency"
          data={ADMIN_SOURCE_CURRENCIES}
          clearable
          searchable
          {...form.getInputProps("sourceCurrency")}
        />
        <SelectBox placeholder="Stage" data={ADMIN_STAGES} clearable {...form.getInputProps("stage")} />
      </Filter>

      {error && !loading && (
        <p className={styles.loadError} role="alert">
          {error}
        </p>
      )}

      <CustomerTransfersTable
        transfers={transfers}
        loading={loading}
        filtered={activeFilterCount > 0 || !!debouncedSearch.trim()}
        failed={!!error && !loading}
        onOpen={(t) => setOpenId(t.id)}
        onAction={(transfer, action) => setPending({ action, transfer })}
      />

      <PaginationComponent
        active={active}
        setActive={setActive}
        setLimit={(v) => {
          setLimit(v);
          setActive(1);
        }}
        limit={limit}
        total={pages}
      />

      <CustomerTransferDrawer
        opened={!!openId}
        onClose={() => setOpenId(null)}
        transfer={details.transfer}
        loading={details.loading}
        error={details.error}
        retry={details.retry}
        onAction={(action) => details.transfer && setPending({ action, transfer: details.transfer })}
      />

      <TransferActionModal
        action={pending?.action ?? null}
        transfer={pending?.transfer ?? null}
        onClose={() => setPending(null)}
        onDone={done}
      />
    </TabsPanel>
  );
}
