import { useCallback, useEffect, useRef, useState } from "react";
import { parseError } from "@/lib/actions/auth";
import { fetchRates } from "@/lib/api/send-money";
import { RATE_REFRESH_SECONDS } from "@/lib/data/send-money/rates";
import { RateDirection } from "@/lib/data/send-money/types";

/**
 * The live rate for a chosen pair (GET /send-money/rates?from=&to=), fetched
 * when both currencies are set and again every RATE_REFRESH_SECONDS.
 * `secondsLeft` counts down to the next refresh.
 */
export function useSendMoneyRate(
  from: string | null,
  to: string | null,
  /** stop refreshing (keeps the last rate), e.g. once the payment is being made */
  paused = false,
) {
  const [direction, setDirection] = useState<RateDirection | null>(null);
  const [loading, setLoading] = useState(false);
  // the API's message when the rate can't be fetched
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(RATE_REFRESH_SECONDS);
  const request = useRef(0);

  const ready = !!from && !!to && from !== to;

  const fetchRate = useCallback(async () => {
    if (!ready) return;
    const id = ++request.current;
    setLoading(true);
    try {
      const { data } = await fetchRates(from, to);
      if (id !== request.current) return; // the pair changed meanwhile
      const list = data?.data?.directions ?? [];
      setDirection(
        list.find((d) => d.from === from && d.to === to) ?? list[0] ?? null,
      );
      setError(null);
    } catch (err) {
      if (id !== request.current) return;
      // keep showing the last rate if a refresh fails; flag it either way
      setError(parseError(err) || "Couldn't fetch the exchange rate");
    } finally {
      if (id === request.current) {
        setLoading(false);
        setSecondsLeft(RATE_REFRESH_SECONDS);
      }
    }
  }, [from, to, ready]);

  // new pair: drop the old rate and fetch at once
  useEffect(() => {
    setDirection(null);
    setError(null);
    setSecondsLeft(RATE_REFRESH_SECONDS);
    if (!ready) {
      request.current++;
      setLoading(false);
      return;
    }
    fetchRate();
  }, [fetchRate, ready]);

  // tick every second; at zero, refresh (the countdown restarts when it answers)
  useEffect(() => {
    if (!ready || paused) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [ready, paused]);

  useEffect(() => {
    if (ready && !paused && secondsLeft === 0 && !loading) fetchRate();
  }, [secondsLeft, ready, paused, loading, fetchRate]);

  const label = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return { direction, loading, error, secondsLeft, label, refresh: fetchRate };
}
