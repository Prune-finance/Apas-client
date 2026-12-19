"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Skeleton } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import Image from "next/image";

import CountryFlag, { currencyFlagCode } from "@/ui/components/CountryFlag";
import { fetchDashboardRates } from "@/lib/api/dashboard";
import { useDashboardData, useTicker } from "@/lib/hooks/dashboard";
import { groupDigits, percentText } from "@/lib/data/dashboard/format";
import type { DashboardCurrency, RatePair, RateSide } from "@/lib/data/dashboard/types";
import trendDown from "@/assets/icons/dashboard/trend-down.svg";
import trendUp from "@/assets/icons/dashboard/trend-up.svg";
import styles from "./styles/styles.module.scss";

/** used until the first response says how often to ask again */
const DEFAULT_REFRESH_SECONDS = 60;

/** rows on show at once; with more, they scroll up one at a time */
const VISIBLE_ROWS = 3;
/** Figma rate table: Currencies, Buy, Sell in three equal columns, all left-aligned */
const COLUMNS = ["33.333%", "33.333%", "33.334%"];

function Columns() {
  return (
    <colgroup>
      {COLUMNS.map((w, i) => (
        <col key={i} style={{ width: w }} />
      ))}
    </colgroup>
  );
}

const flagOf = (c: DashboardCurrency) => currencyFlagCode(c.code, c.countryCode);

/** "₦1,900" for Buy (with the quote's symbol), "1,990.87" for Sell; "—" with no rate. */
const rateText = (side: RateSide, symbol = "") =>
  side.source === "UNAVAILABLE" || side.displayRate == null
    ? "—"
    : `${symbol}${groupDigits(side.displayRate, { trimZeros: true })}`;

/** The "↘ 1%" badge; none without a trend (always the case for a market rate). */
function ChangeBadge({ side }: { side: RateSide }) {
  if (!side.trend || side.changePercent == null || side.source !== "PAIR") return null;
  const cls =
    side.trend === "UP" ? styles.changeUp : side.trend === "DOWN" ? styles.changeDown : styles.changeFlat;
  return (
    <span className={cls}>
      {side.trend !== "FLAT" && (
        <Image src={side.trend === "UP" ? trendUp : trendDown} alt="" width={12} height={12} />
      )}
      {percentText(side.changePercent)}%
    </span>
  );
}

function RateRow({ r, copy, rowRef }: { r: RatePair; copy?: boolean; rowRef?: React.Ref<HTMLTableRowElement> }) {
  return (
    // the second copy is only there for the loop: hidden from screen readers
    <tr ref={rowRef} aria-hidden={copy || undefined}>
      <td>
        <span className={styles.pair}>
          <span className={styles.flagPair}>
            <CountryFlag code={flagOf(r.base)} size={24} round />
            <CountryFlag code={flagOf(r.quote)} size={24} round />
          </span>
          {r.pair}
        </span>
      </td>
      <td>
        <span className={styles.sellCell}>
          <b>{rateText(r.buy, r.quote.symbol)}</b>
          <ChangeBadge side={r.buy} />
        </span>
      </td>
      <td>
        <span className={styles.sellCell}>
          <b>{rateText(r.sell)}</b>
          <ChangeBadge side={r.sell} />
        </span>
      </td>
    </tr>
  );
}

/** Today's Rates (GET /dashboard/rates): Buy and Sell as quote currency per 1 base. */
export function TodaysRates() {
  const { data, error, loading, reload } = useDashboardData("rates", () => fetchDashboardRates());
  const interval = data?.refreshIntervalSeconds || DEFAULT_REFRESH_SECONDS;
  const [secondsLeft, setSecondsLeft] = useState(interval);

  // a new response (or a failed one) restarts the countdown
  useEffect(() => {
    if (!loading) setSecondsLeft(interval);
  }, [loading, interval, data]);

  useEffect(() => {
    if (loading) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (secondsLeft === 0 && !loading) reload();
  }, [secondsLeft, loading, reload]);

  const rows = data?.rates ?? [];
  // provider.message ("Market rates are temporarily unavailable…") under the card:
  // hidden for now, the unavailable side still shows "—"
  // const note = data?.provider?.message;

  // More pairs than fit: they scroll up one at a time (Figma prototype: hold
  // 0.8s, slide 2s, linear), paused while hovered or focused. With reduced
  // motion they stay put and the list scrolls by hand instead.
  const reduceMotion = useReducedMotion();
  const overflow = rows.length > VISIBLE_ROWS;
  const [paused, setPaused] = useState(false);
  const ticker = useTicker(rows.length, { enabled: overflow && !reduceMotion, paused });
  const firstRow = useRef<HTMLTableRowElement>(null);
  const [rowHeight, setRowHeight] = useState(72);
  useLayoutEffect(() => {
    const h = firstRow.current?.getBoundingClientRect().height;
    if (h) setRowHeight(h);
  }, [rows.length]);
  const looping = overflow && !reduceMotion;

  return (
    <section className={styles.rateCard}>
      <div className={styles.rateHead}>
        <h3>Today&apos;s Rates</h3>
        {data && rows.length > 0 && (
          <span className={styles.refresh}>
            Refreshes in <b>{secondsLeft}s</b>
          </span>
        )}
      </div>

      {!data && loading ? (
        <Skeleton height={222} my={16} />
      ) : !data && error ? (
        <p className={styles.empty} role="alert">
          {error}
        </p>
      ) : rows.length ? (
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <table className={styles.rateTable}>
            <Columns />
            <thead>
              <tr>
                <th>Currencies</th>
                <th>Buy</th>
                <th>Sell</th>
              </tr>
            </thead>
          </table>
          <div
            className={overflow ? (looping ? styles.rateViewport : styles.rateViewportScroll) : undefined}
            style={overflow ? { height: rowHeight * VISIBLE_ROWS } : undefined}
          >
            <table
              className={styles.rateTable}
              style={
                looping
                  ? {
                      transform: `translateY(${-ticker.step * rowHeight}px)`,
                      transition: ticker.instant ? "none" : `transform ${ticker.slideMs}ms linear`,
                    }
                  : undefined
              }
            >
              <Columns />
              <tbody>
                {rows.map((r, i) => (
                  <RateRow key={r.pair} r={r} rowRef={i === 0 ? firstRow : undefined} />
                ))}
                {looping && rows.map((r) => <RateRow key={`${r.pair}-copy`} r={r} copy />)}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className={styles.empty}>No rates are set up yet.</p>
      )}

      {/* {note && <p className={styles.rateNote}>{note}</p>} */}
    </section>
  );
}
