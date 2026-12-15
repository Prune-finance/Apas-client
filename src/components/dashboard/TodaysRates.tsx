"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@mantine/core";
import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";

import CountryFlag from "@/ui/components/CountryFlag";
import { fetchRates } from "@/lib/api/send-money";
import { useCurrencyLists } from "@/lib/hooks/send-money/useCurrencyLists";
import { RATE_REFRESH_SECONDS } from "@/lib/data/send-money/rates";
import { RateDirection } from "@/lib/data/send-money/types";
import styles from "./styles/styles.module.scss";

const MAX_PAIRS = 4;

type RateRow = {
  from: string;
  to: string;
  buy: number | null;
  sell: number | null;
  /** % change of the buy rate since the dashboard was opened */
  change: number | null;
};

const rateOf = (list: RateDirection[], from: string, to: string) => {
  const d = list.find((x) => x.from === from && x.to === to);
  return d ? Number(d.rate) || null : null;
};

const fmt = (n: number | null) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-US", { maximumFractionDigits: n < 10 ? 4 : 2 }).format(n);

/** Live rates for the first sending currency's pairs, refreshed every RATE_REFRESH_SECONDS. */
export function TodaysRates() {
  const { load } = useCurrencyLists();
  const [pairs, setPairs] = useState<{ from: string; to: string }[]>([]);
  const [rows, setRows] = useState<RateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(RATE_REFRESH_SECONDS);
  const firstBuy = useRef(new Map<string, number>());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const all = await load(null);
      const from = all?.send[0]?.code;
      if (!from) {
        if (!cancelled) setLoading(false);
        return;
      }
      const options = await load({ side: "from", code: from });
      if (cancelled) return;
      const found = (options?.receive ?? [])
        .filter((c) => c.code !== from)
        .slice(0, MAX_PAIRS)
        .map((c) => ({ from, to: c.code }));
      setPairs(found);
      if (!found.length) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const refresh = useCallback(async () => {
    if (!pairs.length) return;
    const results = await Promise.allSettled(pairs.map((p) => fetchRates(p.from, p.to)));
    setRows(
      pairs.map((p, i) => {
        const r = results[i];
        const list = r.status === "fulfilled" ? r.value.data?.data?.directions ?? [] : [];
        const buy = rateOf(list, p.from, p.to);
        const sell = rateOf(list, p.to, p.from);
        const key = `${p.from}-${p.to}`;
        if (buy != null && !firstBuy.current.has(key)) firstBuy.current.set(key, buy);
        const start = firstBuy.current.get(key);
        const change = buy != null && start ? ((buy - start) / start) * 100 : null;
        return { ...p, buy, sell, change };
      }),
    );
    setLoading(false);
    setSecondsLeft(RATE_REFRESH_SECONDS);
  }, [pairs]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!pairs.length) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [pairs.length]);

  useEffect(() => {
    if (secondsLeft === 0) refresh();
  }, [secondsLeft, refresh]);

  return (
    <section className={styles.cardBordered}>
      <div className={styles.cardHeader}>
        <h3 className={styles.titleLarge}>Today&apos;s Rates</h3>
        {pairs.length > 0 && (
          <span className={styles.refresh}>
            Refreshes in <b>{secondsLeft}s</b>
          </span>
        )}
      </div>

      {loading ? (
        <Skeleton height={220} />
      ) : rows.length ? (
        <table className={styles.rateTable}>
          <thead>
            <tr>
              <th>Currencies</th>
              <th>Buy</th>
              <th>Sell</th>
              <th aria-label="Change" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const up = (r.change ?? 0) >= 0;
              return (
                <tr key={`${r.from}-${r.to}`}>
                  <td>
                    <span className={styles.pair}>
                      <span className={styles.flagPair}>
                        <CountryFlag code={r.from} size={20} round />
                        <CountryFlag code={r.to} size={20} round />
                      </span>
                      {r.from}/{r.to}
                    </span>
                  </td>
                  <td>
                    <b>{fmt(r.buy)}</b>
                  </td>
                  <td>
                    <b>{fmt(r.sell)}</b>
                  </td>
                  <td>
                    {r.change != null && r.change !== 0 && (
                      <span
                        className={styles.status}
                        style={{
                          background: up ? "#E8FAF0" : "#FFF3F0",
                          border: `1px solid ${up ? "#12B76A" : "#DB340B"}`,
                          color: up ? "#12B76A" : "#DB340B",
                          gap: 4,
                        }}
                      >
                        {up ? <IconTrendingUp size={14} /> : <IconTrendingDown size={14} />}
                        {Math.abs(r.change).toFixed(2)}%
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className={styles.empty}>No rates available right now.</p>
      )}
    </section>
  );
}
