"use client";

import { useEffect, useMemo } from "react";
import { Box } from "@mantine/core";
import type { UseFormReturnType } from "@mantine/form";
import Filter from "@/ui/components/Filter";
import { SelectBox } from "@/ui/components/Inputs";
import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { useCurrencyLists } from "@/lib/hooks/send-money/useCurrencyLists";
import styles from "@/components/transactions/styles/page.module.scss";

/** The Filter panel's values: GET /send-money/transfers?currency=&from=&to= */
export type TransferFilters = { currency: string | null; createdAt: [Date | null, Date | null] };
export const emptyTransferFilters: TransferFilters = { currency: null, createdAt: [null, null] };

export const FILTER_PANEL_ID = "transactions-filter-panel";

type Props = {
  opened: boolean;
  toggle: () => void;
  form: UseFormReturnType<TransferFilters>;
  onApply: (values: TransferFilters) => void;
  onClear: () => void;
};

/**
 * The shared Filter panel with a currency and a date range. The tabs pick the
 * status, so the panel has none. Currencies (GET /send-money/currencies) load
 * the first time the panel opens.
 */
export default function TransactionsFilter({ opened, toggle, form, onApply, onClear }: Props) {
  const { load, get } = useCurrencyLists();
  useEffect(() => {
    if (opened) load(null);
  }, [opened, load]);

  const { send, receive } = get(null);
  const currencies = useMemo(() => {
    const codes = new Set([...send, ...receive].map((c) => c.code.toUpperCase()));
    // keep a picked currency listed even before the list loads
    const picked = form.values.currency;
    if (picked) codes.add(picked);
    return Array.from(codes).sort().map((c) => ({ value: c, label: c }));
  }, [send, receive, form.values.currency]);

  return (
    <Box id={FILTER_PANEL_ID}>
      <Filter<TransferFilters> opened={opened} toggle={toggle} form={form} isStatus onApply={onApply} onClear={onClear}>
        <SelectBox
          placeholder="Currency"
          data={currencies}
          renderOption={({ option }) => (
            <span className={styles.option}>
              <CountryFlag code={currencyFlagCode(option.value)} size={16} round />
              {option.label}
            </span>
          )}
          clearable
          searchable
          {...form.getInputProps("currency")}
        />
      </Filter>
    </Box>
  );
}
