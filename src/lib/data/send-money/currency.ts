// Currency lists, quotes and conversions (no requests).
import {
  CurrencyAnchor,
  CurrencyInfo,
  CurrencyLists,
  CurrencyOption,
  PillCurrency,
  Quote,
  RateDirection,
} from "./types";

const asCurrency = (c: unknown): PillCurrency | null => {
  if (typeof c === "string") return { code: c };
  const o = c as Partial<CurrencyInfo> | null;
  return o?.code
    ? {
        code: o.code,
        name: o.name,
        symbol: o.symbol,
        countryCode: o.countryCode,
      }
    : null;
};

const unique = (list: (PillCurrency | null)[]) => {
  const seen = new Map<string, PillCurrency>();
  list.forEach((c) => c && !seen.has(c.code) && seen.set(c.code, c));
  return Array.from(seen.values());
};

/**
 * Reads an answer into the two pickers' lists. /send-money/currencies gives
 * `send` and `receive`; with /currency-options?from=NGN each option's
 * `currency` is the receiving side (and the reverse for ?to=).
 */
export function readLists(
  raw: unknown,
  anchor: CurrencyAnchor | null,
): CurrencyLists {
  const data = (raw ?? {}) as Record<string, unknown>;
  const options = (
    Array.isArray(data.options) ? data.options : Array.isArray(raw) ? raw : []
  ).filter(
    (o): o is CurrencyOption =>
      !!o && typeof o === "object" && "from" in o && "to" in o,
  );
  const info = (code: string) =>
    asCurrency(options.find((o) => o.currency?.code === code)?.currency) ?? {
      code,
    };

  if (anchor) {
    // the side that wasn't picked lists what the pick pairs with
    const other = unique(
      options.map((o) => info(anchor.side === "from" ? o.to : o.from)),
    );
    return anchor.side === "from"
      ? { send: [], receive: other, options }
      : { send: other, receive: [], options };
  }

  const list = (v: unknown) =>
    Array.isArray(v) ? unique(v.map(asCurrency)) : null;
  const both =
    list(data.currencies) ??
    (Array.isArray(raw) && !options.length ? list(raw) : null);
  return {
    send:
      list(data.send) ??
      list(data.from) ??
      both ??
      unique(options.map((o) => info(o.from))),
    receive:
      list(data.receive) ??
      list(data.to) ??
      both ??
      unique(options.map((o) => info(o.to))),
    options,
  };
}

export const listKey = (anchor: CurrencyAnchor | null) =>
  anchor ? `${anchor.side}:${anchor.code}` : "";

const num = (v: string | null | undefined) =>
  v == null || v === "" ? null : Number(v);

/**
 * The quote for an amount on a pair. Fee = flat + percent of the amount
 * (percent is a percentage, e.g. "0.5000" = 0.5%); total debit = amount + fee.
 */
export function quoteFor(
  option: RateDirection | null | undefined,
  amount: number,
): Quote | null {
  if (!option) return null;
  const rate = Number(option.rate) || 0;
  const fee =
    (num(option.fee.flat) ?? 0) +
    (amount * (num(option.fee.percent) ?? 0)) / 100;
  const receiveAmount = convert(option, amount, "receive") ?? 0;
  return {
    receiveAmount,
    rate,
    fee,
    feeCurrency: option.fee.currency || option.from,
    totalDebit: amount + fee,
    displayRate: option.displayRate,
    min: num(option.minSendAmount),
    max: num(option.maxSendAmount),
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Converts with a rate, either way. `DIVIDE` (1 GBP = 2050 NGN): receive =
 * send ÷ rate, send = receive × rate. `MULTIPLY`: receive = send × rate,
 * send = receive ÷ rate. Rounded to 2 decimals.
 */
export function convert(
  direction: RateDirection | null | undefined,
  value: number,
  to: "receive" | "send",
): number | null {
  const rate = Number(direction?.rate);
  if (!direction || !rate || !value) return null;
  const divide = direction.operation !== "MULTIPLY";
  const toReceive = to === "receive";
  return round2(divide === toReceive ? value / rate : value * rate);
}

/**
 * The least the recipient can get, in the "to" currency. A transfer whose
 * received amount is below this can't go ahead. Currencies not listed have no
 * minimum here (the rate's own limits still apply).
 */
export const MIN_RECEIVE: Record<string, number> = {
  GBP: 1,
  EUR: 10,
  USD: 100,
  NGN: 1000,
};

export const minReceiveFor = (currency: string | null | undefined) =>
  (currency && MIN_RECEIVE[currency.toUpperCase()]) || null;
