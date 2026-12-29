"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Loader, Menu, ScrollArea } from "@mantine/core";

import CountryFlag from "@/ui/components/CountryFlag";
import { useCurrencyLists } from "@/lib/hooks/send-money/useCurrencyLists";
import { useSendMoneyRate } from "@/lib/hooks/send-money/useSendMoneyRate";
import { convert } from "@/lib/data/send-money/currency";
import { PillCurrency } from "@/lib/data/send-money/types";
import { formatNumber } from "@/lib/utils";
import { useFitText } from "@/lib/hooks/useFitText";
import swapIcon from "@/assets/icons/dashboard/swap.svg";
import chevronDown from "@/assets/icons/dashboard/chevron-down.svg";
import styles from "./styles/styles.module.scss";

type PillProps = {
  value: string | null;
  items: PillCurrency[];
  loading: boolean;
  onOpen: () => void;
  onPick: (code: string) => void;
  label: string;
};

function CurrencyPill({ value, items, loading, onOpen, onPick, label }: PillProps) {
  return (
    <Menu position="bottom-end" shadow="md" width={200} onOpen={onOpen}>
      <Menu.Target>
        <button type="button" className={styles.currencyPill} aria-label={label}>
          <span className={styles.pillLabel}>
            {value && <CountryFlag code={value} size={20} round />}
            {value ?? "Select"}
          </span>
          <span style={{ width: 16, height: 16, display: "grid", placeItems: "center" }}>
            <Image src={chevronDown} alt="" width={9} height={5} />
          </span>
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        <ScrollArea.Autosize mah={240}>
          {loading && !items.length ? (
            <Menu.Label>
              <Loader size="xs" />
            </Menu.Label>
          ) : items.length ? (
            items.map((c) => (
              <Menu.Item
                key={c.code}
                leftSection={<CountryFlag code={c.code} size={18} round />}
                onClick={() => onPick(c.code)}
                fz={12}
              >
                {c.code}
                {c.name ? ` · ${c.name}` : ""}
              </Menu.Item>
            ))
          ) : (
            <Menu.Label>No currencies available</Menu.Label>
          )}
        </ScrollArea.Autosize>
      </Menu.Dropdown>
    </Menu>
  );
}

const money = (value: number, code: string | null) => {
  if (!code) return formatNumber(value, false);
  try {
    return formatNumber(value, true, code);
  } catch {
    return `${code} ${formatNumber(value, false)}`;
  }
};

/**
 * Quick quote with the live Send Money rates. "Send" opens the Send Money page
 * with the pair and amount filled in.
 */
export function SendMoneyCalculator({ canSend }: { canSend: boolean }) {
  const router = useRouter();
  const { load, get } = useCurrencyLists();
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [amount, setAmount] = useState("");

  // preselect: first sending currency, then the first currency it pairs with
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const all = await load(null);
      const first = all?.send[0]?.code;
      if (cancelled || !first) return;
      setFrom(first);
      const pairs = await load({ side: "from", code: first });
      const other = pairs?.receive.find((c) => c.code !== first)?.code;
      if (!cancelled && other) setTo(other);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const sendList = get(null);
  const receiveList = from ? get({ side: "from", code: from }) : sendList;

  const pickFrom = async (code: string) => {
    setFrom(code);
    const pairs = await load({ side: "from", code });
    const offered = (pairs?.receive ?? []).filter((c) => c.code !== code);
    setTo((current) =>
      current && offered.some((c) => c.code === current) ? current : offered[0]?.code ?? null,
    );
  };

  const swap = async () => {
    if (!from || !to) return;
    const pairs = await load({ side: "from", code: to });
    const ok = pairs?.receive.some((c) => c.code === from);
    setFrom(to);
    setTo(ok ? from : pairs?.receive.find((c) => c.code !== to)?.code ?? null);
  };

  const { direction, loading, error } = useSendMoneyRate(from, to);
  const sendValue = Number(amount.replace(/,/g, "")) || 0;
  const receiveValue = convert(direction, sendValue, "receive") ?? 0;

  // long amounts shrink as they're typed so they fit the box (from 20px down to 12px)
  const sendFit = useFitText<HTMLInputElement>(amount);
  const receiveFit = useFitText<HTMLSpanElement>(`${receiveValue}${to}`);

  const goSend = () => {
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (sendValue) params.set("amount", String(sendValue));
    router.push(`/send-money?${params.toString()}`);
  };

  return (
    <section className={styles.calcCard}>
      <div className={styles.calcContent}>
        <h3>Send Money</h3>

        <div className={styles.calcBoxes}>
          <div className={styles.amountBox}>
            <div className={styles.amountField}>
              <label htmlFor="dash-send-amount">You send</label>
              <input
                ref={sendFit}
                id="dash-send-amount"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  const v = e.target.value.replace(/[^\d.]/g, "");
                  if (/^\d*\.?\d{0,2}$/.test(v)) setAmount(v);
                }}
              />
            </div>
            <CurrencyPill
              label="Currency you send"
              value={from}
              items={sendList.send}
              loading={sendList.loading}
              onOpen={() => load(null)}
              onPick={pickFrom}
            />
          </div>

          <button
            type="button"
            className={styles.swapBtn}
            onClick={swap}
            disabled={!from || !to}
            aria-label="Swap currencies"
          >
            <Image src={swapIcon} alt="" width={34} height={34} />
          </button>

          <div className={styles.amountBox}>
            <div className={styles.amountField}>
              <label>You Receive</label>
              <span ref={receiveFit} className={styles.amountValue}>
                {loading && !direction ? <Loader size="xs" /> : money(receiveValue, to)}
              </span>
            </div>
            <CurrencyPill
              label="Currency you receive"
              value={to}
              items={receiveList.receive.filter((c) => c.code !== from)}
              loading={receiveList.loading}
              onOpen={() => from && load({ side: "from", code: from })}
              onPick={setTo}
            />
          </div>
        </div>

      </div>
      {error && <p className={styles.calcError}>{error}</p>}

      <button
        type="button"
        className={styles.sendBtn}
        onClick={goSend}
        disabled={!canSend || !from || !to}
        title={canSend ? undefined : "You don't have permission to send money"}
      >
        Send
      </button>
    </section>
  );
}
