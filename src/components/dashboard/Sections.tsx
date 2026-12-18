"use client";
import Link from "next/link";
import Image from "next/image";

import { QUICK_LINKS, WHATS_NEW } from "@/lib/data/dashboard";
import alertTriangle from "@/assets/icons/dashboard/alert-triangle.svg";
import slidersIcon from "@/assets/icons/dashboard/sliders-03.svg";
import styles from "./styles/styles.module.scss";

/** Section 1 (Snackbar – Subtle): shown while a transaction is still pending. */
export function PendingBanner({ count }: { count: number }) {
  if (!count) return null;
  return (
    <div className={styles.banner} role="status">
      <Image src={alertTriangle} alt="" width={24} height={24} />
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

/** Section 2 (Horizontal Icon Menu with Labels): shortcuts to the sidebar's pages. */
export function QuickLinks({
  onCustomise,
  customising = false,
}: {
  /** turns the dashboard's arrange mode on / off */
  onCustomise?: () => void;
  customising?: boolean;
} = {}) {
  return (
    <section className={styles.quick}>
      <div className={styles.quickHeader}>
        <h2>Quick Links</h2>
        {/* the "Customise dashboard" text is hidden for now: just the button */}
        {onCustomise && <div className={styles.customise}>
          <button
            type="button"
            className={styles.customiseBtn}
            aria-label={customising ? "Finish arranging the dashboard" : "Customise dashboard: rearrange the sections"}
            aria-pressed={customising}
            title="Rearrange the sections"
            onClick={onCustomise}
          >
            <Image src={slidersIcon} alt="" width={18} height={18} />
          </button>
        </div>}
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
    <section className={styles.newsCard}>
      <div className={styles.newsHead}>
        <h3>What&apos;s New</h3>
        <p>Latest features and updates</p>
      </div>
      {/* not available to customers yet: shown blurred, not readable or clickable */}
      <div className={styles.newsLocked}>
      <div className={styles.newsList} aria-hidden="true">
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
      <span className={styles.newsLockedNote}>Coming soon</span>
      </div>
    </section>
  );
}
