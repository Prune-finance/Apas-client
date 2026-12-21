"use client";

import { Dispatch, SetStateAction } from "react";
import Image from "next/image";
import chevronRight from "@/assets/icons/pagination/chevron-right.svg";
import chevronDark from "@/assets/icons/pagination/chevron-right-dark.svg";
import { pageRange } from "./pageRange";
import styles from "./user.module.scss";

type Props = {
  /** number of pages */
  total: number;
  active: number;
  setActive: Dispatch<SetStateAction<number>>;
  setLimit: Dispatch<SetStateAction<string | null>>;
  limit: string | null;
};

const PAGE_SIZES = ["10", "20", "50", "100"];

/**
 * Pagination for the user dashboard (Figma 15791:300418). Same props as the
 * admin's PaginationComponent, so pages can swap one for the other.
 */
export default function UserPagination({ total, active, setActive, limit, setLimit }: Props) {
  const pages = Math.max(1, total);
  const current = Math.min(Math.max(1, active), pages);
  const sizes = limit && !PAGE_SIZES.includes(limit) ? [...PAGE_SIZES, limit].sort((a, b) => +a - +b) : PAGE_SIZES;

  return (
    <nav className={styles.bar} aria-label="Pagination">
      <label className={styles.showing}>
        Showing:
        <span className={styles.size}>
          <select
            value={limit ?? "10"}
            aria-label="Rows per page"
            onChange={(e) => {
              setActive(1);
              setLimit(e.target.value);
            }}
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Image src={chevronDark} alt="" width={14} height={14} />
        </span>
      </label>

      <ul className={styles.pages}>
        {current > 1 && (
          <li>
            <button type="button" className={`${styles.page} ${styles.prev}`} onClick={() => setActive(current - 1)} aria-label="Previous page">
              <Image src={chevronRight} alt="" width={14} height={14} />
            </button>
          </li>
        )}
        {pageRange(pages, current).map((p, i) =>
          p === "dots" ? (
            <li key={`dots-${i}`}>
              <span className={styles.dots} aria-hidden>
                ...
              </span>
            </li>
          ) : (
            <li key={p}>
              <button
                type="button"
                className={styles.page}
                aria-current={p === current ? "page" : undefined}
                aria-label={`Page ${p}`}
                onClick={() => p !== current && setActive(p)}
              >
                {p}
              </button>
            </li>
          ),
        )}
        {current < pages && (
          <li>
            <button type="button" className={styles.page} onClick={() => setActive(current + 1)} aria-label="Next page">
              <Image src={chevronRight} alt="" width={14} height={14} />
            </button>
          </li>
        )}
      </ul>
    </nav>
  );
}
