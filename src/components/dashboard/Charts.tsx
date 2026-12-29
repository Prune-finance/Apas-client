"use client";
import { useMemo, useState } from "react";
import dayjs from "dayjs";
import Image from "next/image";
import { NativeSelect, Skeleton } from "@mantine/core";
import { BarChart, DonutChart } from "@mantine/charts";

import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import {
  CURRENCY_NAMES,
  DONUT_COLORS,
  colorsFor,
  compactAmount,
} from "@/lib/data/dashboard";
import {
  BREAKDOWN_PERIODS,
  VOLUME_PERIODS,
  groupDigits,
  moneyText,
} from "@/lib/data/dashboard/format";
import { fetchTransactionCounts, fetchTransactionVolume, fetchVolumeBreakdown } from "@/lib/api/dashboard";
import { useDashboardData } from "@/lib/hooks/dashboard";
import type { BreakdownPeriod, VolumePeriod } from "@/lib/data/dashboard/types";
import chevronDown from "@/assets/icons/dashboard/chevron-down.svg";
import { EmptyState } from "./EmptyState";
import styles from "./styles/styles.module.scss";

/** The grey 87×22 select with the Figma chevron; options are values or { value, label }. */
function SmallSelect<T extends string>({
  value,
  data,
  onChange,
  label,
}: {
  value: T;
  data: readonly (T | { value: T; label: string })[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <NativeSelect
      className={styles.select}
      data={data.map((d) => (typeof d === "string" ? d : { value: d.value, label: d.label }))}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value as T)}
      aria-label={label}
      rightSection={<Image src={chevronDown} alt="" width={9} height={5} />}
    />
  );
}

// the ring when there's nothing to count: one grey segment
const EMPTY_RING = [{ name: "No transactions", value: 1, color: "#EAECF0" }];

type SliceLabel = { cx: number; cy: number; midAngle: number; innerRadius: number; outerRadius: number; percent: number };

/** The share, in white, in the middle of its segment (as in Figma); none on slivers. */
function insideLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: SliceLabel) {
  if (percent < 0.04) return null;
  const r = (innerRadius + outerRadius) / 2;
  const a = (-midAngle * Math.PI) / 180;
  return (
    <text
      x={cx + r * Math.cos(a)}
      y={cy + r * Math.sin(a)}
      fill="#fff"
      fontSize={12}
      fontWeight={500}
      textAnchor="middle"
      dominantBaseline="central"
    >
      {`${Math.round(percent * 100)}%`}
    </text>
  );
}

/**
 * Section 4b, Transaction count (Figma 16119:159739): each currency's share of
 * the period's transactions (GET /dashboard/transaction-counts). One currency
 * fills the ring; no transactions leaves it grey, with any currencies listed at 0.
 */
export function TransactionCount() {
  const [period, setPeriod] = useState<BreakdownPeriod>("DAILY");
  const { data, error, loading } = useDashboardData(`count-${period}`, () => fetchTransactionCounts(period));
  // a currency can come back with a count of 0: it's listed, but has no slice
  const items = data?.items ?? [];
  const slices = items.filter((t) => t.count > 0);
  const empty = !slices.length;

  return (
    <section className={styles.expenseCard}>
      <div className={`${styles.cardHeadRule} ${styles.medium}`}>
        <h3>Transaction count</h3>
        <SmallSelect value={period} data={BREAKDOWN_PERIODS} onChange={setPeriod} label="Period" />
      </div>
      {!data && loading ? (
        <Skeleton height={190} mx={24} mb={24} w="auto" />
      ) : (
        <div className={styles.expenseBody} aria-busy={loading}>
          <div className={styles.donut}>
            <DonutChart
              data={
                empty
                  ? EMPTY_RING
                  : slices.map((t, i) => ({
                      name: t.currency.code,
                      value: t.count,
                      color: DONUT_COLORS[i % DONUT_COLORS.length],
                    }))
              }
              size={190}
              thickness={38}
              paddingAngle={0}
              strokeWidth={0}
              // from the top, clockwise; one currency fills the ring with no label
              startAngle={90}
              endAngle={-270}
              pieProps={{ label: slices.length > 1 ? insideLabel : false, labelLine: false, isAnimationActive: false }}
              withTooltip={!empty}
              tooltipDataSource="segment"
              valueFormatter={(v) => `${groupDigits(String(v))} transaction${v === 1 ? "" : "s"}`}
              aria-label={
                empty
                  ? "No transactions in this period"
                  : slices.map((t) => `${t.currency.code} ${t.sharePercent}%`).join(", ")
              }
            />
          </div>
          <div className={styles.countryList}>
            {error ? (
              <p className={styles.countNote} role="alert">
                {error}
              </p>
            ) : !items.length ? (
              <p className={styles.countNote}>No transactions in this period.</p>
            ) : (
              items.map((t) => (
                <div key={t.currency.code} className={styles.countryRow}>
                  <CountryFlag code={currencyFlagCode(t.currency.code, t.currency.countryCode)} size={24} round />
                  <span>{CURRENCY_NAMES[t.currency.code] ?? t.currency.code}</span>
                  <b>{groupDigits(String(t.count))}</b>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/** "Excludes GHS 12,000.00": currencies with no rate right now, left out of the totals. */
function UnconvertedNote({ items }: { items: { currency: string; amount: string }[] }) {
  if (!items.length) return null;
  return (
    <p className={styles.unconverted}>
      Excludes {items.map((u) => `${u.currency} ${groupDigits(u.amount)}`).join(", ")}
    </p>
  );
}

/**
 * Section 5 (GET /dashboard/transaction-volume): one bar per period, every
 * successful transaction converted into the currency picked.
 */
export function TransactionVolume({ currencies }: { currencies: string[] }) {
  const [currency, setCurrency] = useState(currencies[0] ?? "GBP");
  const [period, setPeriod] = useState<VolumePeriod>("12M");
  const { data: volume, error, loading } = useDashboardData(`${currency}:${period}`, () =>
    fetchTransactionVolume(currency, period),
  );

  // the amounts stay strings for the tooltip; the bars need numbers to be drawn
  const shown = volume?.currency ?? currency;
  const data = useMemo(
    () =>
      (volume?.buckets ?? []).map((b) => ({
        label: dayjs(b.start).format("MMM D, YYYY"),
        volume: Number(b.amount) || 0,
        text: moneyText(b.amount, shown),
      })),
    [volume, shown],
  );
  const first = data[0]?.label;
  const last = data[data.length - 1]?.label;
  // nothing successful in the range: keep the empty axes, the message on top
  const noData = !data.some((d) => d.volume > 0);

  return (
    <section className={styles.volumeCard}>
      <div className={`${styles.cardHead} ${styles.semibold}`}>
        <h3>Transaction Volume</h3>
        <div className={styles.selects}>
          {currencies.length > 1 && (
            <SmallSelect value={currency} data={currencies} onChange={setCurrency} label="Currency" />
          )}
          <SmallSelect value={period} data={VOLUME_PERIODS} onChange={setPeriod} label="Range" />
        </div>
      </div>
      {!volume && loading ? (
        <Skeleton height={348} mx={24} w="auto" />
      ) : error ? (
        <p className={styles.empty} role="alert">
          {error}
        </p>
      ) : (
        <div className={styles.volumeChart} aria-busy={loading}>
          {noData && <EmptyState size="sm" className={styles.volumeEmpty} />}
          <BarChart
            h={348}
            data={data}
            dataKey="label"
            series={[{ name: "volume", label: "Volume", color: "#C1DD06" }]}
            barProps={{ radius: 4, maxBarSize: 28 }}
            gridAxis="y"
            gridColor="#F2F4F7"
            strokeDasharray="0"
            tickLine="none"
            withXAxis
            withYAxis
            yAxisProps={{
              tickFormatter: (v: number) => compactAmount(v, shown),
              // with no data the axis would collapse to 0: show a 0 to 1M scale
              domain: noData ? [0, 1_000_000] : undefined,
              width: 60,
              tickMargin: 8,
              tick: { fontSize: 12, fill: "#98A2B3" },
            }}
            xAxisProps={{
              // Figma shows only the first and last period under the bars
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
                    <span>{(payload[0].payload as { text?: string }).text}</span>
                  </div>
                ) : null,
            }}
          />
          <UnconvertedNote items={volume?.conversion.unconverted ?? []} />
        </div>
      )}
    </section>
  );
}

/**
 * Section 6 (GET /dashboard/transaction-volume/breakdown): each currency's
 * volume in its own money, the bar showing its share. Rows with no rate right
 * now have no share: their bar stays empty.
 */
export function VolumeBreakdown() {
  const [period, setPeriod] = useState<BreakdownPeriod>("DAILY");
  const { data, error, loading } = useDashboardData(period, () => fetchVolumeBreakdown(period));
  const items = data?.items ?? [];

  return (
    <section className={styles.breakdownCard}>
      <div className={`${styles.cardHeadRule} ${styles.semibold}`}>
        <h3>Transaction Volume breakdown</h3>
        <SmallSelect value={period} data={BREAKDOWN_PERIODS} onChange={setPeriod} label="Period" />
      </div>
      {!data && loading ? (
        <Skeleton height={160} mx={24} w="auto" />
      ) : error ? (
        <p className={styles.empty} role="alert">
          {error}
        </p>
      ) : items.length ? (
        <div className={styles.bars} aria-busy={loading}>
          {items.map((t, i) => {
            const { bar, track } = colorsFor(t.currency.code, i);
            const share = Math.min(100, Math.max(0, Number(t.sharePercent) || 0));
            return (
              <div key={t.currency.code} className={styles.barRow}>
                <div className={styles.barTop}>
                  <span>
                    <CountryFlag
                      code={currencyFlagCode(t.currency.code, t.currency.countryCode)}
                      size={24}
                      round
                    />
                    {t.currency.name}
                  </span>
                  <b>{moneyText(t.amount, t.currency)}</b>
                </div>
                <div
                  className={styles.track}
                  style={{ background: track }}
                  role="progressbar"
                  aria-valuenow={share}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={
                    t.sharePercent == null
                      ? `${t.currency.name}: no share, no rate right now`
                      : `${t.currency.name}: ${t.sharePercent}% of the volume`
                  }
                >
                  <div className={styles.fill} style={{ width: `${share}%`, background: bar }} />
                </div>
              </div>
            );
          })}
          <UnconvertedNote items={data?.conversion.unconverted ?? []} />
        </div>
      ) : (
        <EmptyState className={styles.emptyPad} />
      )}
    </section>
  );
}
