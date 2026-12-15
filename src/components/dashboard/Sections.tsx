"use client";
import Link from "next/link";
import Image from "next/image";
import { IconAlertTriangle } from "@tabler/icons-react";

import { QUICK_LINKS, WHATS_NEW } from "@/lib/data/dashboard";
import slidersIcon from "@/assets/icons/dashboard/sliders-03.svg";
import styles from "./styles/styles.module.scss";

/** Section 1: shown while a transaction is still pending. */
export function PendingBanner({ count }: { count: number }) {
  if (!count) return null;
  return (
    <div className={styles.banner} role="status">
      <IconAlertTriangle size={24} color="#003E9C" />
      <p>
        {count === 1
          ? "You have a pending transaction"
          : `You have ${count} pending transactions`}
      </p>
      <Link href="/transactions" className={styles.bannerLink}>
        Update transaction
      </Link>
    </div>
  );
}

/** Section 2: shortcuts to the sidebar's pages. */
export function QuickLinks() {
  return (
    <section>
      <div className={styles.quickHeader}>
        <h2>Quick Links</h2>
        <div className={styles.customise}>
          Customise dashboard
          <button
            type="button"
            className={styles.customiseBtn}
            aria-label="Customise dashboard (coming soon)"
            title="Coming soon"
          >
            <Image src={slidersIcon} alt="" width={18} height={18} />
          </button>
        </div>
      </div>
      <div className={styles.quickGrid}>
        {QUICK_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={styles.quickLink}>
            <span className={styles.quickIcon} style={{ background: l.tint }}>
              <Image src={l.icon} alt="" width={24} height={24} />
            </span>
            <span className={styles.quickText}>
              <strong>{l.title}</strong>
              <span>{l.caption}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Section 3b: product updates (static content). */
export function WhatsNew() {
  return (
    <section className={styles.card}>
      <div>
        <h3 className={styles.title} style={{ color: "#1D2939" }}>
          What&apos;s New
        </h3>
        <p className={styles.subtitle}>Latest features and updates</p>
      </div>
      <div className={styles.newsList}>
        {WHATS_NEW.map((item) => (
          <div key={item.title} className={styles.newsItem}>
            <span className={styles.newsIcon}>
              <Image src={item.icon} alt="" width={16} height={16} />
            </span>
            <div className={styles.newsBody}>
              <div className={styles.newsTop}>
                <span className={styles.newsTitle}>
                  <strong>{item.title}</strong>
                  {item.comingSoon && <span className={styles.badgeLemon}>Coming soon</span>}
                </span>
                <span className={styles.badgeSoft}>Start Tour</span>
              </div>
              <p>{item.description}</p>
            </div>
          </div>
        ))}
        <span className={styles.viewAll}>View All Update</span>
      </div>
    </section>
  );
}
