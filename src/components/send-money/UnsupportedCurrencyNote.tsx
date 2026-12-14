import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

/** Shown in place of the beneficiary fields for a currency we have no rules for yet. */
export function UnsupportedCurrencyNote({ currency }: { currency: string }) {
  return (
    <div className={styles.notice} data-tone="warning" role="status">
      <Icon name="alert-warning" />
      <div className={styles.noticeText}>
        <span className={styles.noticeTitle}>Not available for {currency}</span>
        <span>Adding a beneficiary for {currency} is not available yet. Please choose another currency.</span>
      </div>
    </div>
  );
}
