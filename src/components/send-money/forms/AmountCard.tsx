"use client";

import { NumberInput, UnstyledButton } from "@mantine/core";

import { Icon } from "@/components/send-money/Icon";
import { PillCurrency } from "@/lib/data/send-money/types";
import { quoteFor } from "@/lib/data/send-money/currency";
import { RATE_REFRESH_SECONDS } from "@/lib/data/send-money/rates";
import styles from "@/components/send-money/styles/styles.module.scss";
import { CurrencyPill } from "./fields";
import { amountFit, money } from "./transferForm";

type Picker = { items: PillCurrency[]; loading?: boolean; error?: string | null };
type Quote = ReturnType<typeof quoteFor>;

/** "You send ⇄ Recipient gets", the rate, fee and total debit, and their errors. */
export default function AmountCard({
  sendCurrency,
  receiveCurrency,
  checkingSide,
  preloading,
  sendPicker,
  receivePicker,
  onPickSend,
  onPickReceive,
  onOpenPicker,
  typedSide,
  sendAmount,
  receiveInput,
  amount,
  onSendAmount,
  onReceiveAmount,
  canSwap,
  swapTitle,
  onSwap,
  rateReady,
  rateLoading,
  rateCountdown,
  displayRate,
  hasRate,
  quote,
  error,
}: {
  sendCurrency: string | null;
  receiveCurrency: string | null;
  /** the side waiting on a new pick's pairs: its pill shows a spinner */
  checkingSide: "from" | "to" | null;
  preloading: boolean;
  sendPicker: Picker;
  receivePicker: Picker;
  onPickSend: (code: string) => void;
  onPickReceive: (code: string) => void;
  onOpenPicker: (side: "from" | "to") => void;
  typedSide: "send" | "receive";
  sendAmount: number | string;
  receiveInput: number | string;
  /** the amount sent: typed, or worked out from what the recipient gets */
  amount: number;
  onSendAmount: (v: number | string) => void;
  onReceiveAmount: (v: number | string) => void;
  canSwap: boolean;
  swapTitle: string;
  onSwap: () => void;
  rateReady: boolean;
  rateLoading: boolean;
  rateCountdown: string;
  displayRate: string | null | undefined;
  hasRate: boolean;
  quote: Quote;
  error: string | null;
}) {
  return (
    <section id="amount-card" className={styles.card} aria-label="Amount">
      {/* phones only (Figma 16108:172434) */}
      <h2 className={`${styles.amountTitle} ${styles.mobileOnly}`}>Amount</h2>
      <div className={styles.amounts}>
        <div className={`${styles.amountCard} ${styles.amountCardSend}`}>
          <CurrencyPill
            label="Sending currency"
            value={checkingSide === "from" ? null : sendCurrency}
            onChange={onPickSend}
            onOpen={() => onOpenPicker("from")}
            currencies={sendPicker.items}
            loading={sendPicker.loading}
            error={sendPicker.error}
            preloading={checkingSide === "from" || (preloading && !sendCurrency)}
          />
          <div className={styles.amountText}>
            <span className={styles.amountLabel}>You send</span>
            <NumberInput
              id="send-amount"
              aria-label="Amount you send"
              variant="unstyled"
              classNames={{ input: styles.amountInput }}
              data-fit={amountFit("", typedSide === "send" ? sendAmount : amount)}
              placeholder="0"
              thousandSeparator=","
              decimalScale={2}
              allowNegative={false}
              hideControls
              disabled={!rateReady}
              value={typedSide === "send" ? sendAmount : amount || ""}
              onChange={onSendAmount}
            />
          </div>
        </div>

        <UnstyledButton
          className={styles.swap}
          onClick={onSwap}
          disabled={!canSwap}
          aria-label="Swap currencies"
          title={swapTitle}
        >
          <Icon name="switch-horizontal" />
        </UnstyledButton>

        <div className={`${styles.amountCard} ${styles.amountCardReceive}`}>
          <div className={styles.amountText}>
            <span className={styles.amountLabel}>Recipient gets</span>
            <NumberInput
              aria-label="Amount the recipient gets"
              variant="unstyled"
              classNames={{ input: styles.amountInput }}
              data-fit={amountFit("", typedSide === "receive" ? receiveInput : quote?.receiveAmount)}
              placeholder="0"
              thousandSeparator=","
              decimalScale={2}
              allowNegative={false}
              hideControls
              disabled={!hasRate}
              value={typedSide === "receive" ? receiveInput : quote?.receiveAmount || ""}
              onChange={onReceiveAmount}
            />
          </div>
          <CurrencyPill
            label="Receiving currency"
            value={checkingSide === "to" ? null : receiveCurrency}
            onChange={onPickReceive}
            onOpen={() => onOpenPicker("to")}
            currencies={receivePicker.items}
            loading={receivePicker.loading}
            error={receivePicker.error}
            preloading={checkingSide === "to" || (preloading && !receiveCurrency)}
          />
        </div>
      </div>

      <div className={styles.quote}>
        <div className={styles.quoteItem}>
          <span className={styles.quoteLabel}>
            Exchange rate
            {rateReady && (
              <span className={styles.rateTimer} aria-live="off" title={`The rate refreshes every ${RATE_REFRESH_SECONDS} seconds`}>
                {rateLoading ? "Updating…" : `Refreshes in ${rateCountdown}`}
              </span>
            )}
          </span>
          <span className={styles.quoteValue}>
            {rateReady && rateLoading && !hasRate ? "…" : displayRate ?? "—"}
          </span>
        </div>
        <div className={styles.quoteItem}>
          <span className={styles.quoteLabel}>Transfer fee</span>
          <span className={styles.quoteValue}>{quote ? `${money(quote.fee)} ${quote.feeCurrency}` : "—"}</span>
        </div>
        <div className={styles.quoteItem}>
          <span className={styles.quoteLabel}>Total debit</span>
          <span className={styles.quoteValue}>
            {quote ? `${money(quote.totalDebit)} ${sendCurrency}` : "—"}
          </span>
        </div>
      </div>
      {error && (
        <p className={styles.amountError} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
