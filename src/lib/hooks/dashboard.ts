"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "@/lib/api/errors";

/**
 * Loads one dashboard widget's data, again whenever `key` changes (e.g. the
 * period picked). Each widget has its own, so they load in parallel and one
 * slow or failing widget never holds up the others. The last data stays while
 * reloading, so a refresh doesn't flash a skeleton; the API's message is
 * customer-facing, so `error` can be shown as it is.
 */
export function useDashboardData<T>(key: string, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetcherRef
      .current()
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorMessage(err, "We couldn't load this right now."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, error, loading, reload };
}

/**
 * A vertical ticker (Figma: the rate table's prototype): hold `holdMs`, slide
 * up one row over `slideMs` at an even speed, repeat. The rows are drawn twice,
 * so after the last one it jumps back to the start instantly and nothing
 * visibly moves. `paused` (hover, focus) holds it where it is.
 */
export function useTicker(
  count: number,
  { enabled, paused, holdMs = 800, slideMs = 2000 }: {
    enabled: boolean;
    paused: boolean;
    holdMs?: number;
    slideMs?: number;
  },
) {
  const [step, setStep] = useState(0);
  // true for the jump back to the start: no transition
  const [instant, setInstant] = useState(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    let at = 0;
    setInstant(true);
    setStep(0);
    if (!enabled || count < 1) return;
    let timer: ReturnType<typeof setTimeout>;
    const hold = () => {
      timer = setTimeout(() => {
        if (pausedRef.current) return hold();
        at += 1;
        setInstant(false);
        setStep(at);
        timer = setTimeout(() => {
          // past the last row: the copy of the first is on top, so jump back unseen
          if (at >= count) {
            at = 0;
            setInstant(true);
            setStep(0);
          }
          hold();
        }, slideMs);
      }, holdMs);
    };
    hold();
    return () => clearTimeout(timer);
  }, [enabled, count, holdMs, slideMs]);

  return { step, instant, slideMs };
}
