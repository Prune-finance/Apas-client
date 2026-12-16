// Dashboard widgets: where each one sits on a 2-column grid.
//
// A widget is half width (w 1, left or right column) or full width (w 2).
// Rows take the height of their tallest widget. A half widget may sit alone
// in a row, on either side. Empty rows are removed after every change.

export const COLS = 2;

export type WidgetPos = { id: string; x: number; y: number; w: 1 | 2 };
export type WidgetLayout = WidgetPos[];

/**
 * Where a dragged (or keyboard-moved) widget goes:
 * - "row": into row y at column x. A widget already there of the same width
 *   swaps places with it; otherwise what's in the way moves to a new row below.
 * - "before" / "after": a new row of its own, above or below row y.
 */
export type Placement = { x: number; y: number; mode: "row" | "before" | "after" };

const overlaps = (a: WidgetPos, b: WidgetPos) =>
  a.y === b.y && a.x < b.x + b.w && b.x < a.x + a.w;

const clampX = (x: number, w: number) => Math.max(0, Math.min(COLS - w, x));

/** Rows numbered 0, 1, 2… with no empty rows; widgets ordered by row, then column. */
export function normalize(layout: WidgetLayout): WidgetLayout {
  const rows = Array.from(new Set(layout.map((p) => p.y))).sort((a, b) => a - b);
  return layout
    .map((p) => ({ ...p, y: rows.indexOf(p.y), x: clampX(p.x, p.w) }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

/** The default layout: full widgets on their own row, half widgets two to a row. */
export function defaultLayout(items: { id: string; size: "half" | "full" }[]): WidgetLayout {
  const out: WidgetLayout = [];
  let y = 0;
  let x = 0;
  for (const it of items) {
    if (it.size === "full") {
      if (x > 0) y++;
      out.push({ id: it.id, x: 0, y, w: 2 });
      y++;
      x = 0;
    } else {
      out.push({ id: it.id, x, y, w: 1 });
      x++;
      if (x === COLS) {
        x = 0;
        y++;
      }
    }
  }
  return normalize(out);
}

/** Moves widget `id` (optionally at a new width) to `to`. Returns a new layout. */
export function place(
  layout: WidgetLayout,
  id: string,
  to: Placement,
  width?: 1 | 2,
): WidgetLayout {
  const all = normalize(layout);
  const me = all.find((p) => p.id === id);
  if (!me) return all;
  const old = { x: me.x, y: me.y };
  const w = width ?? me.w;
  const rest = all.filter((p) => p.id !== id).map((p) => ({ ...p }));
  const target: WidgetPos = { id, w, x: clampX(to.x, w), y: to.y };

  const insertRow = (at: number) => rest.forEach((p) => p.y >= at && p.y++);

  if (to.mode === "before") {
    insertRow(to.y);
    target.y = to.y;
  } else if (to.mode === "after") {
    insertRow(to.y + 1);
    target.y = to.y + 1;
  } else {
    const blocking = rest.filter((p) => overlaps(p, target));
    // one widget of the same width: they trade places, if its new spot is free
    const swap =
      blocking.length === 1 && blocking[0].w === w && (old.y !== target.y || old.x !== target.x)
        ? blocking[0]
        : null;
    const swapFree =
      swap &&
      !rest.some(
        (p) => p !== swap && overlaps(p, { ...swap, x: old.x, y: old.y }),
      ) &&
      !overlaps(target, { ...swap, x: old.x, y: old.y });
    if (swap && swapFree) {
      swap.x = old.x;
      swap.y = old.y;
    } else if (blocking.length) {
      // the ones in the way go to a new row just below, in their own columns
      insertRow(target.y + 1);
      blocking.forEach((p) => (p.y = target.y + 1));
    }
  }
  return normalize([...rest, target]);
}

/** Keyboard moves from the widget's handle (arrow keys). */
export function nudge(
  layout: WidgetLayout,
  id: string,
  dir: "left" | "right" | "up" | "down",
): WidgetLayout {
  const all = normalize(layout);
  const me = all.find((p) => p.id === id);
  if (!me) return all;
  const lastRow = Math.max(...all.map((p) => p.y));
  const shared = all.some((p) => p.id !== id && p.y === me.y);
  if (dir === "left" || dir === "right") {
    if (me.w === COLS) return all;
    const x = me.x + (dir === "left" ? -1 : 1);
    if (x < 0 || x >= COLS) return all;
    return place(all, id, { x, y: me.y, mode: "row" });
  }
  const up = dir === "up";
  // sharing a row: step out into a row of its own, above or below
  if (shared) return place(all, id, { x: me.x, y: me.y, mode: up ? "before" : "after" });
  // alone: join (or swap with) the row above or below
  const y = me.y + (up ? -1 : 1);
  if (y < 0 || y > lastRow) return all;
  return place(all, id, { x: me.x, y, mode: "row" });
}

/** Half ↔ full width, staying in its row (what's in the way moves below). */
export const resize = (layout: WidgetLayout, id: string): WidgetLayout => {
  const me = layout.find((p) => p.id === id);
  if (!me) return layout;
  return me.w === 2
    ? place(layout, id, { x: 0, y: me.y, mode: "row" }, 1)
    : place(layout, id, { x: 0, y: me.y, mode: "row" }, 2);
};

/** Puts a widget back at the bottom. */
export const append = (layout: WidgetLayout, id: string, w: 1 | 2): WidgetLayout =>
  normalize([
    ...layout.filter((p) => p.id !== id),
    { id, x: 0, w, y: layout.length ? Math.max(...layout.map((p) => p.y)) + 1 : 0 },
  ]);

/**
 * A saved layout, checked against the widgets that exist now: unknown or
 * broken entries are dropped and new widgets are added at the bottom.
 */
export function sanitize(
  saved: unknown,
  items: { id: string; size: "half" | "full" }[],
  hidden: string[],
): WidgetLayout | null {
  if (!Array.isArray(saved)) return null;
  const ids = new Set(items.map((i) => i.id));
  const seen = new Set<string>();
  let layout: WidgetLayout = [];
  for (const p of saved as Partial<WidgetPos>[]) {
    if (!p || typeof p.id !== "string" || !ids.has(p.id) || seen.has(p.id) || hidden.includes(p.id)) continue;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const w = p.w === 2 ? 2 : 1;
    seen.add(p.id);
    layout.push({ id: p.id, w, x: clampX(Math.round(p.x!), w), y: Math.round(p.y!) });
  }
  // overlapping entries (an edited or old save): keep the first, re-add the rest
  const kept: WidgetLayout = [];
  const bumped: string[] = [];
  for (const p of normalize(layout)) {
    if (kept.some((k) => overlaps(k, p))) bumped.push(p.id);
    else kept.push(p);
  }
  layout = kept;
  for (const it of items) {
    if (!seen.has(it.id) && !hidden.includes(it.id)) bumped.push(it.id);
  }
  for (const id of bumped) {
    const size = items.find((i) => i.id === id)?.size;
    layout = append(layout, id, size === "full" ? 2 : 1);
  }
  return normalize(layout);
}
