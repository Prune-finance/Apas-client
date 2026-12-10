"use client";

import { Modal, UnstyledButton } from "@mantine/core";
import { IconInfoCircle, IconX } from "@tabler/icons-react";
import styles from "./styles.module.scss";

// Figma "Rewards Program" overlay (12339:134906), opened from the loyalty chip
export default function RewardsModal({
  opened,
  onClose,
  tier,
  rewardsEarned,
  benefits,
}: {
  opened: boolean;
  onClose: () => void;
  /** "Silver" */
  tier: string;
  /** already formatted, e.g. "₦3,500,000.00" */
  rewardsEarned?: string | null;
  benefits: string[];
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size={428}
      radius={16}
      padding={0}
      withCloseButton={false}
      aria-labelledby="rewards-title"
      classNames={{ body: styles.rewards }}
    >
      <UnstyledButton className={styles.rewardsClose} onClick={onClose} aria-label="Close">
        <IconX size={16} color="#344054" />
      </UnstyledButton>
      <div className={styles.rewardsHead}>
        <h2 id="rewards-title">Rewards Program</h2>
        <p>Your current tier and benefits</p>
      </div>
      <div className={styles.rewardsStats}>
        <div>
          <span>Current Tier</span>
          <strong>{tier}</strong>
        </div>
        {rewardsEarned && (
          <div data-end>
            <span>Rewards Earned</span>
            <strong>{rewardsEarned}</strong>
          </div>
        )}
      </div>
      {benefits.length > 0 && (
        <div className={styles.benefits}>
          <div className={styles.benefitsHead}>
            <span>Current Benefits</span>
            <IconInfoCircle size={16} color="#667085" aria-hidden="true" />
          </div>
          <ul>
            {benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
