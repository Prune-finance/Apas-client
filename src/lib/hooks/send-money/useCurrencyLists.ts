import { useCallback, useRef, useState } from "react";
import { parseError } from "@/lib/actions/auth";
import { fetchCurrencyOptions, fetchSendMoneyCurrencies } from "@/lib/api/send-money";
import { listKey, readLists } from "@/lib/data/send-money/currency";
import { CurrencyAnchor, CurrencyListState, CurrencyLists } from "@/lib/data/send-money/types";

const EMPTY_LISTS: CurrencyListState = {
  send: [],
  receive: [],
  options: [],
  loading: false,
  error: null,
};

/**
 * Loads a picker's list only when asked (a picker is opened or a pick needs
 * checking): GET /send-money/currencies for the first pick, then
 * GET /send-money/currency-options?from= (or ?to=) with that pick.
 * Answers are kept, so reopening a picker doesn't call again.
 */
export function useCurrencyLists() {
  const [lists, setLists] = useState<Record<string, CurrencyListState>>({});
  const pending = useRef(new Map<string, Promise<CurrencyLists | null>>());

  /** `fresh`: call again even if this list was already loaded (e.g. after a swap). */
  const load = useCallback(
    (
      anchor: CurrencyAnchor | null,
      fresh = false,
    ): Promise<CurrencyLists | null> => {
      const key = listKey(anchor);
      const running = pending.current.get(key);
      if (running && !fresh) return running;

      setLists((l) => ({
        ...l,
        [key]: { ...(l[key] ?? EMPTY_LISTS), loading: true, error: null },
      }));
      const request = (
        anchor
          ? fetchCurrencyOptions(anchor)
          : // first pick: every currency that can be sent or received ({ send, receive })
            fetchSendMoneyCurrencies()
      )
        .then(({ data }) => {
          const read = readLists(data?.data, anchor);
          setLists((l) => ({
            ...l,
            [key]: { ...read, loading: false, error: null },
          }));
          return read;
        })
        .catch((err) => {
          // not kept: the next open tries again
          pending.current.delete(key);
          setLists((l) => ({
            ...l,
            [key]: {
              ...EMPTY_LISTS,
              error: parseError(err) || "Couldn't load currencies",
            },
          }));
          return null;
        });
      pending.current.set(key, request);
      return request;
    },
    [],
  );

  const get = useCallback(
    (anchor: CurrencyAnchor | null): CurrencyListState =>
      lists[listKey(anchor)] ?? EMPTY_LISTS,
    [lists],
  );

  return { load, get, all: lists };
}
