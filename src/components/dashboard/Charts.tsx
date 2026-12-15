"use client";
import { useMemo, useState } from "react";
import { NativeSelect, Skeleton } from "@mantine/core";
import { BarChart, DonutChart } from "@mantine/charts";

import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import type { TransactionType } from "@/lib/hooks/transactions";
import { money } from "@/lib/data/transactions/transactionRow";
import {
  CURRENCY_NAMES,
  PERIODS,
  Period,
  VOLUME_RANGES,
  VolumeRange,
  compactAmount,
  currenciesIn,
  monthlyVolume,
  totalsByCurrency,
} from "@/lib/data/dashboard";
import styles from "./styles/styles.module.scss";

type Props = { transactions: TransactionType[]; loading: boolean };

function PeriodSelect({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <NativeSelect
      className={styles.select}
      data={PERIODS}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as Period)}
      aria-label="Period"
    />
  );
}

const nameOf = (code: string) => CURRENCY_NAMES[code] ?? code;

/** Section 4b: money out per currency; the donut shows each currency's share of payments. */
export function ExpenseBreakdown({ transactions, loading }: Props) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const totals = useMemo(
    () => totalsByCurrency(transactions, period, "DEBIT"),
    [transactions, period],
  );

  return (
    <section className={styles.cardBordered}>
      <div className={styles.cardHeader}>
        <h3 className={styles.titleMedium}>Expense breakdown</h3>
        <PeriodSelect value={period} onChange={setPeriod} />
      </div>
      {loading ? (
        <Skeleton height={200} />
      ) : totals.length ? (
        <div className={styles.donutWrap}>
          <DonutChart
            data={totals.map((t) => ({
              name: t.currency,
              value: t.count,
              color: t.bar,
            }))}
            size={180}
            thickness={28}
            withLabels
            withLabelsLine={false}
            labelsType="percent"
            tooltipDataSource="segment"
            valueFormatter={(v) => `${v} payment${v === 1 ? "" : "s"}`}
          />
          <div className={styles.legend}>
            {totals.map((t) => (
              <div key={t.currency} className={styles.legendRow}>
                <span className={styles.legendName}>
                  <span className={styles.dot} style={{ background: t.bar }} />
                  <CountryFlag code={currencyFlagCode(t.currency)} size={20} round />
                  {nameOf(t.currency)}
                </span>
                <b>{money(t.amount, t.currency)}</b>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className={styles.empty}>No completed payments in this period.</p>
      )}
    </section>
  );
}

/** Section 5: completed volume per month for one currency. */
export function TransactionVolume({ transactions, loading }: Props) {
  const currencies = useMemo(() => currenciesIn(transactions), [transactions]);
  const [picked, setPicked] = useState<string | null>(null);
  const [range, setRange] = useState<VolumeRange>("12 months");
  const currency = picked && currencies.includes(picked) ? picked : currencies[0] ?? "EUR";
  const data = useMemo(
    () => monthlyVolume(transactions, currency, range),
    [transactions, currency, range],
  );

  return (
    <section className={styles.card}>
      <div className={styles.cardHeader}>
        <h3 className={styles.title}>Transaction Volume</h3>
        <div className={styles.selects}>
          {currencies.length > 1 && (
            <NativeSelect
              className={styles.select}
              data={currencies}
              value={currency}
              onChange={(e) => setPicked(e.currentTarget.value)}
              aria-label="Currency"
            />
          )}
          <NativeSelect
            className={styles.select}
            data={VOLUME_RANGES}
            value={range}
            onChange={(e) => setRange(e.currentTarget.value as VolumeRange)}
            aria-label="Range"
          />
        </div>
      </div>
      {loading ? (
        <Skeleton height={300} />
      ) : (
        <BarChart
          h={300}
          data={data}
          dataKey="month"
          series={[{ name: "volume", label: "Volume", color: "#C1DD06" }]}
          barProps={{ radius: 4, maxBarSize: 28 }}
          gridAxis="y"
          strokeDasharray="0"
          tickLine="none"
          yAxisProps={{
            tickFormatter: (v: number) => compactAmount(v, currency),
            width: 64,
          }}
          xAxisProps={{ interval: 0, angle: 0, tick: { fontSize: 12, fill: "#98A2B3" } }}
          tooltipProps={{
            cursor: { fill: "rgba(193, 221, 6, 0.08)" },
            content: ({ active, payload, label }) =>
              active && payload?.length ? (
                <div className={styles.chartTooltip}>
                  <span>{label}</span>
                  {money(Number(payload[0].value) || 0, currency)}
                </div>
              ) : null,
          }}
          styles={{ axis: { fontSize: 12 } }}
        />
      )}
    </section>
  );
}

/** Section 6: every completed transaction per currency, as shares of the period. */
export function VolumeBreakdown({ transactions, loading }: Props) {
  const [period, setPeriod] = useState<Period>("Monthly");
  const totals = useMemo(
    () => totalsByCurrency(transactions, period),
    [transactions, period],
  );

  return (
    <section className={styles.card}>
      <div className={styles.cardHeaderRule}>
        <h3 className={styles.titleMedium}>Transaction Volume breakdown</h3>
        <PeriodSelect value={period} onChange={setPeriod} />
      </div>
      {loading ? (
        <Skeleton height={160} />
      ) : totals.length ? (
        <div className={styles.bars}>
          {totals.map((t) => (
            <div key={t.currency} className={styles.barRow}>
              <div className={styles.barTop}>
                <span className={styles.legendName}>
                  <CountryFlag code={currencyFlagCode(t.currency)} size={20} round />
                  {nameOf(t.currency)}
                </span>
                <b>{money(t.amount, t.currency)}</b>
              </div>
              <div
                className={styles.track}
                style={{ background: t.track }}
                role="progressbar"
                aria-valuenow={t.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${nameOf(t.currency)}: ${t.percent}% of transactions`}
              >
                <div className={styles.fill} style={{ width: `${t.percent}%`, background: t.bar }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>No completed transactions in this period.</p>
      )}
    </section>
  );
}
