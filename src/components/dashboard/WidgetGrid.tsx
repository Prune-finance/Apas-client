"use client";
import {
  PointerEvent as ReactPointerEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  append,
  COLS,
  defaultLayout,
  normalize,
  nudge,
  place,
  Placement,
  resize,
  sanitize,
  WidgetLayout,
} from "@/lib/data/dashboard/widgetLayout";
import styles from "./styles/styles.module.scss";

export type DashboardWidget = {
  id: string;
  /** shown on the widget's handle, and read out to screen readers */
  label: string;
  /** the default width: half (one column) or full (both) */
  size: "full" | "half";
  /** false: can't be hidden (e.g. Quick Links, which has the "Customise" button) */
  hideable?: boolean;
  node: ReactNode;
};

const STORAGE_KEY = "dashboard:widgets:v1";
/** the order saved by the earlier "arrange sections" version, used once if there's no layout yet */
const OLD_ORDER_KEY = "dashboard:section-order";
/** one column below this width: widgets stack and can't be dragged */
const SINGLE_COLUMN = "(max-width: 1024px)";

type Saved = { layout: WidgetLayout; hidden: string[] };

function readSaved(items: DashboardWidget[]): Saved {
  const fallback = { layout: defaultLayout(items), hidden: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Saved>;
      const hidden = Array.isArray(parsed.hidden)
        ? parsed.hidden.filter(
            (id): id is string =>
              typeof id === "string" && items.some((i) => i.id === id && i.hideable !== false),
          )
        : [];
      const layout = sanitize(parsed.layout, items, hidden);
      if (layout) return { layout, hidden };
    }
    const old = JSON.parse(window.localStorage.getItem(OLD_ORDER_KEY) || "null");
    if (Array.isArray(old)) {
      const ordered = [
        ...old.map((id) => items.find((i) => i.id === id)).filter((i): i is DashboardWidget => !!i),
        ...items.filter((i) => !old.includes(i.id)),
      ];
      return { layout: defaultLayout(ordered), hidden: [] };
    }
  } catch {
    // unreadable: the default layout
  }
  return fallback;
}

const sameLayout = (a: WidgetLayout, b: WidgetLayout) => JSON.stringify(a) === JSON.stringify(b);

/** The nearest element that scrolls (the dashboard may scroll inside a container). */
function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const { overflowY } = getComputedStyle(n);
    if (/(auto|scroll)/.test(overflowY) && n.scrollHeight > n.clientHeight) return n;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

type Drag = {
  id: string;
  pointerId: number;
  /** where in the widget it was grabbed */
  grabX: number;
  grabY: number;
  /** the pointer now (viewport) */
  px: number;
  py: number;
  /** the layout when the drag began (Escape goes back to it) */
  start: WidgetLayout;
  scroller: HTMLElement;
};

/**
 * The dashboard as widgets on a 2-column grid. Drag a widget by its handle
 * (the pill on its top edge) to anywhere: either column, a row of its own, or
 * onto another widget to swap places. The handle also takes the arrow keys.
 * Widgets can be made half / full width and hidden (shown again from the
 * "Customise dashboard" bar). The layout is saved in this browser.
 */
export function WidgetGrid({
  widgets,
  customising,
  resetKey,
  editable = true,
}: {
  widgets: DashboardWidget[];
  /**
   * false: the default layout, with no handles (no moving, resizing or hiding).
   * A layout saved earlier is kept in storage for when it's turned back on.
   */
  editable?: boolean;
  /** "Customise dashboard" is on: handles always shown, hidden widgets listed */
  customising: boolean;
  /** bump to go back to the default layout */
  resetKey: number;
}) {
  const defaultsKey = widgets.map((w) => `${w.id}:${w.size}`).join("|");
  const widgetsRef = useRef(widgets);
  widgetsRef.current = widgets;

  const [layout, setLayout] = useState<WidgetLayout>(() => defaultLayout(widgets));
  const [hidden, setHidden] = useState<string[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [single, setSingle] = useState(false);
  const [announce, setAnnounce] = useState("");

  const gridRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef(new Map<string, HTMLDivElement>());
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // read after mount: localStorage isn't there on the server
  useEffect(() => {
    if (!editable) {
      setLayout(defaultLayout(widgetsRef.current));
      setHidden([]);
      return;
    }
    const saved = readSaved(widgetsRef.current);
    setLayout(saved.layout);
    setHidden(saved.hidden);
  }, [defaultsKey, editable]);

  useEffect(() => {
    if (!resetKey) return;
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(OLD_ORDER_KEY);
    setLayout(defaultLayout(widgetsRef.current));
    setHidden([]);
    setAnnounce("Dashboard reset to the default layout");
  }, [resetKey]);

  useEffect(() => {
    const mq = window.matchMedia(SINGLE_COLUMN);
    const update = () => setSingle(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const save = useCallback((next: WidgetLayout, nextHidden: string[]) => {
    setLayout(next);
    setHidden(nextHidden);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ layout: next, hidden: nextHidden }));
    } catch {
      // storage full or blocked: the layout still applies until the page reloads
    }
  }, []);

  const labelOf = (id: string) => widgets.find((w) => w.id === id)?.label ?? "Widget";
  const where = (l: WidgetLayout, id: string) => {
    const p = l.find((x) => x.id === id);
    if (!p) return "";
    const side = p.w === COLS ? "full width" : p.x === 0 ? "left" : "right";
    return `row ${p.y + 1}, ${side}`;
  };

  // ── Smooth moves (FLIP): widgets that change place slide there ──
  const lastRects = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, DOMRect>();
    slotRefs.current.forEach((el, id) => {
      const rect = el.getBoundingClientRect();
      next.set(id, rect);
      const prev = lastRects.current.get(id);
      if (reduce || !prev || id === dragRef.current?.id) return;
      const dx = prev.left - rect.left;
      const dy = prev.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      cardRefs.current.get(id)?.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
        { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      );
    });
    lastRects.current = next;
  }, [layout, hidden]);

  // ── Dragging ──
  /** keeps the dragged card under the pointer, wherever its slot is now */
  const followPointer = useCallback(() => {
    const d = dragRef.current;
    if (!d) return;
    const slot = slotRefs.current.get(d.id);
    const card = cardRefs.current.get(d.id);
    if (!slot || !card) return;
    const r = slot.getBoundingClientRect();
    card.style.transform = `translate(${d.px - d.grabX - r.left}px, ${d.py - d.grabY - r.top}px)`;
  }, []);

  useLayoutEffect(followPointer, [layout, followPointer]);

  /** Where the pointer would drop the dragged widget, or null to leave it as is. */
  const targetAt = (px: number, py: number, d: Drag): Placement | null => {
    const grid = gridRef.current;
    if (!grid) return null;
    const me = layoutRef.current.find((p) => p.id === d.id);
    if (!me) return null;
    const g = grid.getBoundingClientRect();
    const col = Math.max(0, Math.min(COLS - 1, Math.floor(((px - g.left) / g.width) * COLS)));
    const x = me.w === COLS ? 0 : col;

    const rects = layoutRef.current.map((p) => ({ p, r: slotRefs.current.get(p.id)?.getBoundingClientRect() }));
    const inside = (r: DOMRect | undefined) =>
      !!r && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;

    // over its own spot: stay put (keeps it from flickering between places)
    if (inside(rects.find((x) => x.p.id === d.id)?.r)) return null;

    // over another widget: top quarter → a row above, bottom quarter → below, else its place
    const over = rects.find((x) => x.p.id !== d.id && inside(x.r));
    if (over?.r) {
      const rel = (py - over.r.top) / over.r.height;
      if (rel < 0.25) return { x, y: over.p.y, mode: "before" };
      if (rel > 0.75) return { x, y: over.p.y, mode: "after" };
      return { x: me.w === COLS ? 0 : over.p.w === COLS ? col : over.p.x, y: over.p.y, mode: "row" };
    }

    // empty space: the row the pointer is level with (its free column), or above / below all
    const rows = new Map<number, { top: number; bottom: number }>();
    rects.forEach(({ p, r }) => {
      if (!r) return;
      const band = rows.get(p.y);
      rows.set(p.y, band ? { top: Math.min(band.top, r.top), bottom: Math.max(band.bottom, r.bottom) } : { top: r.top, bottom: r.bottom });
    });
    const sorted = Array.from(rows.entries()).sort((a, b) => a[0] - b[0]);
    if (!sorted.length) return null;
    if (py < sorted[0][1].top) return { x, y: sorted[0][0], mode: "before" };
    const last = sorted[sorted.length - 1];
    if (py > last[1].bottom) return { x, y: last[0], mode: "after" };
    const level = sorted.find(([, b]) => py >= b.top && py <= b.bottom);
    return level ? { x, y: level[0], mode: "row" } : null;
  };

  const moveTo = (px: number, py: number) => {
    const d = dragRef.current;
    if (!d) return;
    d.px = px;
    d.py = py;
    const to = targetAt(px, py, d);
    if (to) {
      const next = place(layoutRef.current, d.id, to);
      if (!sameLayout(next, layoutRef.current)) setLayout(next);
    }
    followPointer();
  };

  // scroll while the pointer is near the top or bottom of the screen
  useEffect(() => {
    if (!drag) return;
    let frame = 0;
    const tick = () => {
      const d = dragRef.current;
      if (!d) return;
      const edge = 72;
      const speed =
        d.py < edge ? -Math.ceil((edge - d.py) / 4) : d.py > window.innerHeight - edge ? Math.ceil((d.py - (window.innerHeight - edge)) / 4) : 0;
      if (speed) {
        d.scroller.scrollTop += speed;
        moveTo(d.px, d.py);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs for the whole drag
  }, [drag?.id]);

  const endDrag = (cancel: boolean) => {
    const d = dragRef.current;
    if (!d) return;
    const card = cardRefs.current.get(d.id);
    if (card) card.style.transform = "";
    const final = cancel ? d.start : layoutRef.current;
    setDrag(null);
    dragRef.current = null;
    save(final, hidden);
    setAnnounce(cancel ? `${labelOf(d.id)}: move cancelled` : `${labelOf(d.id)} moved to ${where(final, d.id)}`);
  };

  const onHandleDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (single || e.button !== 0) return;
    const card = cardRefs.current.get(id);
    if (!card) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = card.getBoundingClientRect();
    const d: Drag = {
      id,
      pointerId: e.pointerId,
      grabX: e.clientX - r.left,
      grabY: e.clientY - r.top,
      px: e.clientX,
      py: e.clientY,
      start: layoutRef.current,
      scroller: scrollParent(gridRef.current),
    };
    dragRef.current = d;
    setDrag(d);
  };

  const onHandleMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) moveTo(e.clientX, e.clientY);
  };

  const onHandleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) endDrag(false);
  };

  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && endDrag(true);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- for the whole drag
  }, [drag?.id]);

  // ── Keyboard and toolbar ──
  const onHandleKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    const dir = ({ ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } as const)[
      e.key as "ArrowLeft"
    ];
    if (!dir || drag) return;
    e.preventDefault();
    if (single && (dir === "left" || dir === "right")) return;
    const next = nudge(layout, id, dir);
    if (sameLayout(next, layout)) return;
    save(next, hidden);
    setAnnounce(`${labelOf(id)} moved to ${where(next, id)}`);
    // the handle keeps focus after the move
    requestAnimationFrame(() => document.getElementById(`widget-handle-${id}`)?.focus());
  };

  const toggleSize = (id: string) => {
    const next = resize(layout, id);
    save(next, hidden);
    setAnnounce(`${labelOf(id)} is now ${next.find((p) => p.id === id)?.w === COLS ? "full width" : "half width"}`);
  };

  const hide = (id: string) => {
    save(normalize(layout.filter((p) => p.id !== id)), [...hidden, id]);
    setAnnounce(`${labelOf(id)} hidden. Show it again from Customise dashboard.`);
  };

  const show = (id: string) => {
    const size = widgets.find((w) => w.id === id)?.size;
    save(append(layout, id, size === "full" ? 2 : 1), hidden.filter((h) => h !== id));
    setAnnounce(`${labelOf(id)} added at the bottom`);
  };

  const byId = new Map(widgets.map((w) => [w.id, w]));
  const placed = layout.filter((p) => byId.has(p.id) && !hidden.includes(p.id));

  return (
    <>
      {/* shown whenever a widget is hidden, so it can always be brought back,
          even with the "Customise dashboard" button hidden */}
      {editable && hidden.length > 0 && (
        <div className={styles.widgetTray}>
          <span>Hidden widgets:</span>
          {hidden.map((id) => (
            <button key={id} type="button" className={styles.widgetTrayChip} onClick={() => show(id)}>
              <span aria-hidden="true">+</span> {labelOf(id)}
            </button>
          ))}
        </div>
      )}

      <div
        ref={gridRef}
        className={[styles.widgets, customising ? styles.widgetsCustomising : "", drag ? styles.widgetsDragging : ""].join(" ")}
      >
        {placed.map((p) => {
          const w = byId.get(p.id)!;
          const isDragging = drag?.id === p.id;
          return (
            <div
              key={p.id}
              ref={(el) => {
                if (el) slotRefs.current.set(p.id, el);
                else slotRefs.current.delete(p.id);
              }}
              className={[styles.widgetSlot, isDragging ? styles.widgetSlotDragging : ""].join(" ")}
              style={{ gridColumn: `${p.x + 1} / span ${p.w}`, gridRow: p.y + 1 }}
            >
              <div
                ref={(el) => {
                  if (el) cardRefs.current.set(p.id, el);
                  else cardRefs.current.delete(p.id);
                }}
                className={[styles.widget, isDragging ? styles.widgetDragging : ""].join(" ")}
              >
                {editable && <div className={styles.widgetBar}>
                  <button
                    id={`widget-handle-${p.id}`}
                    type="button"
                    className={styles.widgetHandle}
                    aria-label={`Move ${w.label} (${where(placed, p.id)}). Drag, or use the arrow keys.`}
                    title={single ? w.label : `Drag to move ${w.label}`}
                    onPointerDown={(e) => onHandleDown(e, p.id)}
                    onPointerMove={onHandleMove}
                    onPointerUp={onHandleUp}
                    onPointerCancel={() => endDrag(true)}
                    onKeyDown={(e) => onHandleKey(e, p.id)}
                  >
                    <span className={styles.widgetGrip} aria-hidden="true">⠿</span>
                    <span className={styles.widgetName}>{w.label}</span>
                  </button>
                  {!single && (
                    <button
                      type="button"
                      className={styles.widgetAction}
                      onClick={() => toggleSize(p.id)}
                      aria-label={p.w === COLS ? `Make ${w.label} half width` : `Make ${w.label} full width`}
                      title={p.w === COLS ? "Half width" : "Full width"}
                    >
                      {p.w === COLS ? "½" : "↔"}
                    </button>
                  )}
                  {w.hideable !== false && (
                    <button
                      type="button"
                      className={styles.widgetAction}
                      onClick={() => hide(p.id)}
                      aria-label={`Hide ${w.label}`}
                      title="Hide"
                    >
                      ×
                    </button>
                  )}
                </div>}
                <div className={styles.widgetBody}>{w.node}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.srOnly} aria-live="polite">
        {announce}
      </div>
    </>
  );
}
