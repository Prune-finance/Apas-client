"use client";
import { ReactNode, useCallback, useEffect, useState } from "react";

import styles from "./styles/styles.module.scss";

export type DashboardSection = {
  id: string;
  /** shown on the section while arranging, and read out by the move buttons */
  label: string;
  /** "half" sections sit two to a row when they're next to each other */
  size: "full" | "half";
  node: ReactNode;
};

const STORAGE_KEY = "dashboard:section-order";

/** The saved order, keeping only sections that still exist and adding new ones at the end. */
function readOrder(ids: string[]): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return ids;
    const kept = saved.filter((id): id is string => typeof id === "string" && ids.includes(id));
    return [...kept, ...ids.filter((id) => !kept.includes(id))];
  } catch {
    return ids;
  }
}

const move = (order: string[], id: string, to: number) => {
  const next = order.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
  return next;
};

/**
 * The dashboard's sections in the customer's own order (saved in this browser).
 * While `arranging`, each section can be dragged to a new place, or moved with
 * its up / down buttons (keyboard and touch, where dragging doesn't work).
 */
export function ArrangeableSections({
  sections,
  arranging,
  resetKey,
}: {
  sections: DashboardSection[];
  arranging: boolean;
  /** bump to go back to the default order */
  resetKey: number;
}) {
  const defaults = sections.map((s) => s.id);
  const defaultsKey = defaults.join("|");
  const [order, setOrder] = useState<string[]>(defaults);
  const [dragging, setDragging] = useState<string | null>(null);

  // read after mount: localStorage isn't there on the server
  useEffect(() => {
    setOrder(readOrder(defaultsKey.split("|")));
  }, [defaultsKey]);

  useEffect(() => {
    if (!resetKey) return;
    window.localStorage.removeItem(STORAGE_KEY);
    setOrder(defaultsKey.split("|"));
  }, [resetKey, defaultsKey]);

  const save = useCallback((next: string[]) => {
    setOrder(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage full or blocked: the order still applies until the page reloads
    }
  }, []);

  const byId = new Map(sections.map((s) => [s.id, s]));
  const items = order.map((id) => byId.get(id)).filter((s): s is DashboardSection => !!s);

  // a half section only shares a row with the half section next to it;
  // one left on its own takes the full width, so there's no empty gap
  const wide = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    if (items[i].size === "full") continue;
    if (items[i + 1]?.size === "half") i++;
    else wide.add(items[i].id);
  }

  return (
    <div className={styles.sections}>
      {items.map((s, i) => {
        const full = s.size === "full" || wide.has(s.id);
        return (
          <div
            key={s.id}
            className={[
              styles.sectionSlot,
              full ? styles.sectionFull : "",
              arranging ? styles.sectionArranging : "",
              dragging === s.id ? styles.sectionDragging : "",
            ].join(" ")}
            draggable={arranging}
            onDragStart={(e) => {
              setDragging(s.id);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", s.id);
            }}
            onDragOver={(e) => {
              if (!arranging || !dragging) return;
              e.preventDefault();
              if (dragging !== s.id) setOrder((o) => move(o, dragging, o.indexOf(s.id)));
            }}
            onDrop={(e) => {
              e.preventDefault();
              save(order);
              setDragging(null);
            }}
            onDragEnd={() => {
              save(order);
              setDragging(null);
            }}
          >
            {arranging && (
              <div className={styles.sectionBar}>
                <span className={styles.sectionGrip} aria-hidden="true">⠿</span>
                <span className={styles.sectionLabel}>{s.label}</span>
                <button
                  type="button"
                  className={styles.sectionMove}
                  aria-label={`Move ${s.label} up`}
                  disabled={i === 0}
                  onClick={() => save(move(order, s.id, i - 1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.sectionMove}
                  aria-label={`Move ${s.label} down`}
                  disabled={i === items.length - 1}
                  onClick={() => save(move(order, s.id, i + 1))}
                >
                  ↓
                </button>
              </div>
            )}
            {/* while arranging, the section's own links and inputs are switched off */}
            <div className={styles.sectionBody} aria-hidden={arranging || undefined}>
              {s.node}
            </div>
          </div>
        );
      })}
    </div>
  );
}
