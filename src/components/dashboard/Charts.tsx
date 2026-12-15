"use client";
import { useMemo, useState } from "react";
import Image from "next/image";
import { NativeSelect, Skeleton } from "@mantine/core";
import { BarChart, DonutChart } from "@mantine/charts";

import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import type { TransactionType } from "@/lib/hooks/transactions";
import { money } from "@/lib/data/transactions/transactionRow";
import {
  CURRENCY_LONG_NAMES,
  CURRENCY_NAMES,
  DONUT_COLORS,
  PERIODS,
  VOLUME_RANGES,
  compactAmount,
  currenciesIn,
  monthlyVolume,
  moneyExact,
  plainAmount,
  totalsByCurrency,
} from "@/lib/data/dashboard";
import chevronDown from "@/assets/icons/dashboard/chevron-down.svg";
import { EmptyState } from "./EmptyState";
import styles from "./styles/styles.module.scss";

type Props = { transactions: TransactionType[]; loading: boolean };

/** The grey 87×22 select with the Figma chevron. */
function SmallSelect<T extends string>({
  value,
  data,
  onChange,
  label,
}: {
  value: T;
  data: readonly T[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <NativeSelect
      className={styles.select}
      data={data as unknown as string[]}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as T)}
      aria-label={label}
      rightSection={<Image src={chevronDown} alt="" width={9} height={5} />}
    />
  );
}

/** Section 4b: money out per currency; the donut shows each currency's share of payments. */
export function ExpenseBreakdown({ transactions, loading }: Props) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("Daily");
  const totals = useMemo(
    () => totalsByCurrency(transactions, period, "DEBIT"),
    [transactions, period],
  );

  return (
    <section className={styles.expenseCard}>
      <div className={`${styles.cardHeadRule} ${styles.medium}`}>
        <h3>Expense breakdown</h3>
        <SmallSelect value={period} data={PERIODS} onChange={setPeriod} label="Period" />
      </div>
      {loading ? (
        <Skeleton height={190} mx={24} mb={24} w="auto" />
      ) : totals.length ? (
        <div className={styles.expenseBody}>
          <div className={styles.donut}>
            <DonutChart
              data={totals.map((t, i) => ({
                name: t.currency,
                value: t.count,
                color: DONUT_COLORS[i % DONUT_COLORS.length],
              }))}
              size={190}
              thickness={38}
              paddingAngle={0}
              strokeWidth={0}
              withLabels
              withLabelsLine={false}
              labelsType="percent"
              tooltipDataSource="segment"
              valueFormatter={(v) => `${v} payment${v === 1 ? "" : "s"}`}
            />
          </div>
          <div className={styles.countryList}>
            {totals.map((t) => (
              <div key={t.currency} className={styles.countryRow}>
                <CountryFlag code={currencyFlagCode(t.currency)} size={24} round />
                <span>{CURRENCY_NAMES[t.currency] ?? t.currency}</span>
                <b>{plainAmount(t.amount)}</b>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState className={styles.emptyPad} />
      )}
    </section>
  );
}

/** Section 5: completed volume per month for one currency. */
export function TransactionVolume({ transactions, loading }: Props) {
  const currencies = useMemo(() => currenciesIn(transactions), [transactions]);
  const [picked, setPicked] = useState<string | null>(null);
  const [range, setRange] = useState<(typeof VOLUME_RANGES)[number]>("12 months");
  const currency = picked && currencies.includes(picked) ? picked : currencies[0] ?? "GBP";
  const data = useMemo(
    () => monthlyVolume(transactions, currency, range),
    [transactions, currency, range],
  );
  const first = data[0]?.month;
  const last = data[data.length - 1]?.month;
  // nothing completed in the range: keep the empty axes, the message on top
  const noData = !data.some((d) => Number(d.volume) > 0);

  return (
    <section className={styles.volumeCard}>
      <div className={`${styles.cardHead} ${styles.semibold}`}>
        <h3>Transaction Volume</h3>
        <div className={styles.selects}>
          {currencies.length > 1 && (
            <SmallSelect value={currency} data={currencies} onChange={setPicked} label="Currency" />
          )}
          <SmallSelect value={range} data={VOLUME_RANGES} onChange={setRange} label="Range" />
        </div>
      </div>
      {loading ? (
        <Skeleton height={348} mx={24} w="auto" />
      ) : (
        <div className={styles.volumeChart}>
          {noData && <EmptyState size="sm" className={styles.volumeEmpty} />}
          <BarChart
            h={348}
            data={data}
            dataKey="month"
            series={[{ name: "volume", label: "Volume", color: "#C1DD06" }]}
            barProps={{ radius: 4, maxBarSize: 28 }}
            gridAxis="y"
            gridColor="#F2F4F7"
            strokeDasharray="0"
            tickLine="none"
            withXAxis
            withYAxis
            yAxisProps={{
              tickFormatter: (v: number) => compactAmount(v, currency),
              // with no data the axis would collapse to 0: show a 0 to 1M scale
              domain: noData ? [0, 1_000_000] : undefined,
              width: 60,
              tickMargin: 8,
              tick: { fontSize: 12, fill: "#98A2B3" },
            }}
            xAxisProps={{
              // Figma shows only the first and last month under the bars
              ticks: first && last ? [first, last] : undefined,
              interval: 0,
              tickMargin: 10,
              tick: { fontSize: 12, fill: "#98A2B3" },
            }}
            tooltipAnimationDuration={150}
            tooltipProps={{
              cursor: false,
              position: undefined,
              content: ({ active, payload }) =>
                active && payload?.length ? (
                  <div className={styles.chartTooltip}>
                    <span>{money(Number(payload[0].value) || 0, currency)}</span>
                  </div>
                ) : null,
            }}
          />
        </div>
      )}
    </section>
  );
}

/** Section 6: every completed transaction per currency, as shares of the period. */
export function VolumeBreakdown({ transactions, loading }: Props) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("Daily");
  const totals = useMemo(
    () => totalsByCurrency(transactions, period),
    [transactions, period],
  );

  return (
    <section className={styles.breakdownCard}>
      <div className={`${styles.cardHeadRule} ${styles.semibold}`}>
        <h3>Transaction Volume breakdown</h3>
        <SmallSelect value={period} data={PERIODS} onChange={setPeriod} label="Period" />
      </div>
      {loading ? (
        <Skeleton height={160} mx={24} w="auto" />
      ) : totals.length ? (
        <div className={styles.bars}>
          {totals.map((t) => {
            const name = CURRENCY_LONG_NAMES[t.currency] ?? t.currency;
            return (
              <div key={t.currency} className={styles.barRow}>
                <div className={styles.barTop}>
                  <span>
                    <CountryFlag code={currencyFlagCode(t.currency)} size={24} round />
                    {name}
                  </span>
                  <b>{moneyExact(t.amount, t.currency)}</b>
                </div>
                <div
                  className={styles.track}
                  style={{ background: t.track }}
                  role="progressbar"
                  aria-valuenow={t.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${name}: ${t.percent}% of transactions`}
                >
                  <div className={styles.fill} style={{ width: `${t.percent}%`, background: t.bar }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState className={styles.emptyPad} />
      )}
    </section>
  );
}
