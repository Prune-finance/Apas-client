"use client";

import { useEffect, useState } from "react";
import { Loader, Modal, UnstyledButton } from "@mantine/core";
import { apiErrorMessage } from "@/lib/api/errors";
import { CollectionBank } from "@/lib/data/send-money/types";
import { fetchCollectionBanks } from "@/lib/api/send-money";
import { Icon } from "./Icon";
import styles from "@/components/send-money/styles/styles.module.scss";

// Figma: Choose bank to deposit to (16007:183726)

// The design's logos, used when the API gives none for a bank of that name
const KNOWN_LOGOS: [RegExp, string][] = [
  [/fidelity/i, "bank-fidelity"],
  [/premiums*trust/i, "bank-premium-trust"],
  [/providus/i, "bank-providus"],
];

function BankLogo({ bank }: { bank: CollectionBank }) {
  if (bank.logo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={bank.logo} alt="" width={40} height={40} />;
  const known = KNOWN_LOGOS.find(([re]) => re.test(bank.name))?.[1];
  return known ? <Icon name={known} ext="png" /> : <Icon name="bank" />;
}

export default function ChooseBankModal({
  opened,
  onClose,
  onContinue,
  currency,
  transferId,
  submitting,
  error,
}: {
  opened: boolean;
  onClose: () => void;
  /** with the chosen bank: the page asks for the PIN, then submits the transfer */
  onContinue: (bank: CollectionBank) => void;
  /** the sending currency and draft: passed to GET /send-money/collection-banks */
  currency: string;
  transferId?: string | null;
  submitting?: boolean;
  /** why the submit failed */
  error?: string | null;
}) {
  const [banks, setBanks] = useState<CollectionBank[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!opened) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    fetchCollectionBanks({ currency, transferId: transferId ?? undefined })
      .then((list) => {
        if (cancelled) return;
        setBanks(list);
        setSelected((s) => (s && list.some((b) => b.id === s) ? s : list[0]?.id ?? null));
      })
      .catch((err) => !cancelled && setLoadError(apiErrorMessage(err, "Couldn't load the banks")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [opened, currency, transferId]);

  const chosen = banks.find((b) => b.id === selected) ?? null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={685}
      radius={16}
      padding={0}
      withCloseButton={false}
      aria-labelledby="choose-bank-title"
      classNames={{ content: styles.bankModal, body: styles.bankBody }}
    >
      <div className={styles.bankHeader}>
        <div className={styles.bankHeading}>
          <h2 id="choose-bank-title" className={styles.bankTitle}>Choose bank to deposit to</h2>
          <p className={styles.bankSub}>What bank would you like to deposit to?</p>
        </div>
        <UnstyledButton className={styles.bankClose} onClick={onClose} aria-label="Close">
          <Icon name="cancel" />
        </UnstyledButton>
      </div>

      {loading ? (
        <div className={styles.authState}>
          <Loader size="sm" color="#97ad05" />
        </div>
      ) : loadError ? (
        <p className={styles.authMessage} data-tone="danger" role="alert">{loadError}</p>
      ) : !banks.length ? (
        <p className={styles.authMessage}>No bank is available to deposit to right now.</p>
      ) : (
      <div className={styles.bankList} role="radiogroup" aria-label="Bank to deposit to">
        {banks.map((bank) => {
          const active = bank.id === selected;
          return (
            <UnstyledButton
              key={bank.id}
              role="radio"
              aria-checked={active}
              className={styles.bankOption}
              data-selected={active || undefined}
              disabled={submitting}
              onClick={() => setSelected(bank.id)}
            >
              <span className={styles.bankLogo}>
                <BankLogo bank={bank} />
              </span>
              <span className={styles.bankText}>
                <span className={styles.bankName}>{bank.name}</span>
                {bank.feePercent != null && (
                  <span className={styles.bankFee}>Transaction fee {bank.feePercent}%</span>
                )}
              </span>
              {active ? <Icon name="radio-on" /> : <span className={styles.radioOff} aria-hidden="true" />}
            </UnstyledButton>
          );
        })}
      </div>
      )}

      {error && (
        <p className={styles.authMessage} data-tone="danger" role="alert">{error}</p>
      )}

      <div className={styles.bankDivider} />

      <div className={styles.bankFooter}>
        <button type="button" className={`${styles.pillBtn} ${styles.cancelBtn} ${styles.pillBtnLg}`} onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className={styles.payBtn}
          disabled={!chosen || submitting}
          onClick={() => chosen && onContinue(chosen)}
        >
          {submitting ? "Submitting…" : "Continue to payment"}
        </button>
      </div>
    </Modal>
  );
}
