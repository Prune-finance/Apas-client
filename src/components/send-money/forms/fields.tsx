"use client";

import { ReactNode } from "react";
import { IconCheck } from "@tabler/icons-react";
import { Loader, Menu, UnstyledButton } from "@mantine/core";

import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { SelectInputWithInsideLabel, TextInputWithInsideLabel } from "@/ui/components/InputWithLabel";
import { Icon } from "@/components/send-money/Icon";
import { addressFieldRequired } from "@/lib/data/beneficiaries/beneficiaryForm";
import { PillCurrency } from "@/lib/data/send-money/types";
import styles from "@/components/send-money/styles/styles.module.scss";
import { COUNTRY_OPTIONS, TransferForm } from "./transferForm";

/**
 * Currency picker. Empty until a currency is picked; the list is fetched when
 * it opens (`onOpen`), with a loader meanwhile.
 */
export function CurrencyPill({
  value,
  onChange,
  onOpen,
  label,
  currencies,
  loading,
  error,
  preloading,
}: {
  value: string | null;
  onChange: (v: string) => void;
  onOpen: () => void;
  label: string;
  currencies: PillCurrency[];
  loading?: boolean;
  error?: string | null;
  /** the default currency is still being fetched: a spinner instead of "Select" */
  preloading?: boolean;
}) {
  return (
    <Menu position="bottom-start" withinPortal shadow="md" onOpen={onOpen}>
      <Menu.Target>
        <UnstyledButton
          className={styles.currencyPill}
          data-empty={!value || undefined}
          aria-label={`${label}: ${value ?? "not selected"}`}
        >
          {value ? (
            <CountryFlag
              code={currencyFlagCode(value, currencies.find((c) => c.code === value)?.countryCode)}
              size={16}
              round
            />
          ) : preloading ? (
            <Loader size={12} color="#97ad05" aria-hidden />
          ) : null}
          {value ?? (preloading ? "Loading" : "Select")}
          <Icon name="chevron-down" />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown miw={140}>
        {loading ? (
          <div className={styles.currencyLoading} role="status">
            <Loader size={14} color="#97ad05" />
            Fetching currencies…
          </div>
        ) : error ? (
          <Menu.Item disabled fz={12} c="#d92d20">{error}</Menu.Item>
        ) : !currencies.length ? (
          <Menu.Item disabled fz={12}>No currencies available</Menu.Item>
        ) : (
          // the picked currency is always listed, and marked
          (value && !currencies.some((c) => c.code === value)
            ? [{ code: value } as PillCurrency, ...currencies]
            : currencies
          ).map((c) => {
            const selected = c.code === value;
            return (
              <Menu.Item
                key={c.code}
                className={styles.currencyItem}
                data-selected={selected || undefined}
                aria-current={selected || undefined}
                leftSection={<CountryFlag code={currencyFlagCode(c.code, c.countryCode)} size={16} round />}
                rightSection={selected ? <IconCheck size={14} color="#97ad05" aria-hidden /> : undefined}
                onClick={() => onChange(c.code)}
                fz={12}
                title={c.name}
                fw={selected ? 600 : undefined}
              >
                {c.code}
              </Menu.Item>
            );
          })
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

/** Country dropdown with the chosen country's flag on the left (Figma "Intermediary country") */
export function CountrySelect({ label, ...props }: { label: string; value?: string } & Record<string, unknown>) {
  const value = props.value as string | undefined;
  return (
    <SelectInputWithInsideLabel
      label={label}
      data={COUNTRY_OPTIONS}
      searchable
      leftSection={value ? <CountryFlag code={value} size={24} round /> : undefined}
      leftSectionWidth={value ? 47 : undefined}
      rightSection={<Icon name="select-chevron" />}
      rightSectionPointerEvents="none"
      styles={value ? { label: { paddingLeft: 47 } } : undefined}
      {...props}
    />
  );
}

export function SubSection({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className={styles.subSection}>
      <div className={styles.subHead}>
        <div className={styles.subTitleRow}>
          <h3 className={styles.subTitle}>{title}</h3>
          <span className={`${styles.badge} ${styles.badgeOptional}`}>Optional</span>
        </div>
        <div className={styles.divider} />
      </div>
      {note && (
        <div className={styles.infoNote}>
          <Icon name="info-circle" />
          <span>{note}</span>
        </div>
      )}
      {children}
    </div>
  );
}

/**
 * An address block. Asterisks (GET /beneficiaries/requirements): the
 * beneficiary's address needs line 1, city and country; an ultimate creditor /
 * debtor only its name. The sender's address line 2 is optional.
 */
export function AddressFields({
  form,
  prefix,
  nameLabel,
  countryLabel = "Country",
}: {
  form: TransferForm;
  prefix: "beneficiary.address" | "creditor" | "debtor" | "sender";
  nameLabel?: string;
  countryLabel?: string;
}) {
  const isParty = prefix === "creditor" || prefix === "debtor";
  const mark = (k: "line1" | "line2" | "city" | "state" | "postalCode" | "country") =>
    prefix === "beneficiary.address" ? addressFieldRequired(k) : isParty || (prefix === "sender" && k === "line2") ? false : undefined;
  return (
    <div className={styles.fieldGrid}>
      {nameLabel && <TextInputWithInsideLabel label={nameLabel} {...form.getInputProps(`${prefix}.name`)} />}
      <TextInputWithInsideLabel label="Address line 1" withAsterisk={mark("line1")} {...form.getInputProps(`${prefix}.line1`)} />
      <TextInputWithInsideLabel label="Address line 2" withAsterisk={mark("line2")} {...form.getInputProps(`${prefix}.line2`)} />
      <TextInputWithInsideLabel label="City" withAsterisk={mark("city")} {...form.getInputProps(`${prefix}.city`)} />
      {prefix === "beneficiary.address" && (
        <TextInputWithInsideLabel label="State / region" withAsterisk={mark("state")} {...form.getInputProps(`${prefix}.state`)} />
      )}
      <TextInputWithInsideLabel label="Postal code" withAsterisk={mark("postalCode")} {...form.getInputProps(`${prefix}.postalCode`)} />
      <CountrySelect label={countryLabel} withAsterisk={mark("country")} {...form.getInputProps(`${prefix}.country`)} />
    </div>
  );
}
