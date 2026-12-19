/**
 * The pages to show: the first, the last, the current one and its neighbours,
 * with "…" for the gaps, e.g. 1 2 … 10 or 1 … 4 5 6 … 10.
 */
export function pageRange(total: number, active: number): (number | "dots")[] {
  const pages = new Set([1, total, active - 1, active, active + 1].filter((p) => p >= 1 && p <= total));
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const out: (number | "dots")[] = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && p - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) out.push("dots");
    out.push(p);
  });
  return out;
}
