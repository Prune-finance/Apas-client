"use client";

import { useState } from "react";
import { Modal, UnstyledButton } from "@mantine/core";
import { Icon } from "./Icon";
import styles from "./styles.module.scss";

// Figma: Choose bank to deposit to (16007:183726)

// Fees from the design; replace with the API's figures once available
export const DEPOSIT_BANKS = [
  { id: "fidelity", name: "Fidelity Bank", logo: "bank-fidelity", feePercent: 2.5 },
  { id: "premium-trust", name: "Premium Trust Bank", logo: "bank-premium-trust", feePercent: 2.5 },
  { id: "providus", name: "Providus Bank", logo: "bank-providus", feePercent: 2.5 },
];

export default function ChooseBankModal({
  opened,
  onClose,
  onContinue,
}: {
  opened: boolean;
  onClose: () => void;
  onContinue: (bankId: string) => void;
}) {
  const [selected, setSelected] = useState<string>(DEPOSIT_BANKS[0].id);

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

      <div className={styles.bankList} role="radiogroup" aria-label="Bank to deposit to">
        {DEPOSIT_BANKS.map((bank) => {
          const active = bank.id === selected;
          return (
            <UnstyledButton
              key={bank.id}
              role="radio"
              aria-checked={active}
              className={styles.bankOption}
              data-selected={active || undefined}
              onClick={() => setSelected(bank.id)}
            >
              <span className={styles.bankLogo}>
                <Icon name={bank.logo} ext="png" />
              </span>
              <span className={styles.bankText}>
                <span className={styles.bankName}>{bank.name}</span>
                <span className={styles.bankFee}>Transaction fee {bank.feePercent}%</span>
              </span>
              {active ? <Icon name="radio-on" /> : <span className={styles.radioOff} aria-hidden="true" />}
            </UnstyledButton>
          );
        })}
      </div>

      <div className={styles.bankDivider} />

      <div className={styles.bankFooter}>
        <button type="button" className={`${styles.pillBtn} ${styles.cancelBtn} ${styles.pillBtnLg}`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={styles.payBtn} onClick={() => onContinue(selected)}>
          Continue to payment
        </button>
      </div>
    </Modal>
  );
}
