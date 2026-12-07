import { useCallback, useEffect, useRef, useState } from "react";
import createAxiosInstance from "@/lib/axios";
import { parseError } from "@/lib/actions/auth";

// Send Money API: NEXT_PUBLIC_SEND_MONEY_URL, else the accounts service.
const axios = createAxiosInstance("sendMoney");
const ENDPOINT = "/send-money/currency-options";

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  countryCode: string;
}

/** One possible pair for the currency asked about (GET /send-money/currency-options). */
export interface CurrencyOption {
  /** the other side of the pair: the "to" currency when asking with from, and vice versa */
  currency: CurrencyInfo;
  from: string;
  to: string;
  rate: string;
  /** how the rate turns the sent amount into the received one */
  operation: "DIVIDE" | "MULTIPLY";
  displayRate: string;
  rateUpdatedAt: string;
  fee: { flat: string; percent: string; currency: string };
  minSendAmount: string | null;
  maxSendAmount: string | null;
}

/** A rate for one direction (GET /send-money/rates): the option without its currency info. */
export type RateDirection = Omit<CurrencyOption, "currency">;

/** Which currency the user picked last: that side is sent as the query param. */
export type CurrencyAnchor = { side: "from" | "to"; code: string };

export function useCurrencyOptions(anchor: CurrencyAnchor) {
  const [options, setOptions] = useState<CurrencyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    axios
      .get<{ data: { options: CurrencyOption[] } }>(ENDPOINT, {
        // ?from=NGN when the sending currency was picked, ?to=GBP for the receiving one
        params: { [anchor.side]: anchor.code },
      })
      .then(({ data }) => {
        if (!cancelled) setOptions(data?.data?.options ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setOptions([]);
          setError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [anchor.side, anchor.code]);

  return { options, loading, error };
}

export type Quote = {
  receiveAmount: number;
  rate: number;
  fee: number;
  feeCurrency: string;
  totalDebit: number;
  displayRate: string;
  min: number | null;
  max: number | null;
};

const num = (v: string | null | undefined) => (v == null || v === "" ? null : Number(v));

/**
 * The quote for an amount on a pair. Fee = flat + percent of the amount
 * (percent is a percentage, e.g. "0.5000" = 0.5%); total debit = amount + fee.
 */
export function quoteFor(
  option: RateDirection | null | undefined,
  amount: number
): Quote | null {
  if (!option) return null;
  const rate = Number(option.rate) || 0;
  const fee = (num(option.fee.flat) ?? 0) + (amount * (num(option.fee.percent) ?? 0)) / 100;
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

/**
 * Every currency that can be sent or received (GET /send-money/currencies).
 * The side the user picks from lists these; the other side lists what
 * /send-money/currency-options returns for that pick.
 */
export function useSendMoneyCurrencies() {
  const [currencies, setCurrencies] = useState<{ send: CurrencyInfo[]; receive: CurrencyInfo[] }>({
    send: [],
    receive: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    axios
      .get<{ data: { send: CurrencyInfo[]; receive: CurrencyInfo[] } }>("/send-money/currencies")
      .then(({ data }) => {
        if (!cancelled)
          setCurrencies({ send: data?.data?.send ?? [], receive: data?.data?.receive ?? [] });
      })
      .catch((err) => {
        // keep the lists empty and say why
        if (!cancelled) setError(parseError(err) || "Couldn't load currencies");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { currencies, loading, error };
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
  to: "receive" | "send"
): number | null {
  const rate = Number(direction?.rate);
  if (!direction || !rate || !value) return null;
  const divide = direction.operation !== "MULTIPLY";
  const toReceive = to === "receive";
  return round2(divide === toReceive ? value / rate : value * rate);
}

/** How often the live rate is fetched again, in seconds. */
export const RATE_REFRESH_SECONDS = 60;

/**
 * The live rate for a chosen pair (GET /send-money/rates?from=&to=), fetched
 * when both currencies are set and again every RATE_REFRESH_SECONDS.
 * `secondsLeft` counts down to the next refresh.
 */
export function useSendMoneyRate(
  from: string | null,
  to: string | null,
  /** stop refreshing (keeps the last rate), e.g. once the payment is being made */
  paused = false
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
      const { data } = await axios.get<{ data: { directions: RateDirection[] } }>(
        "/send-money/rates",
        { params: { from, to } }
      );
      if (id !== request.current) return; // the pair changed meanwhile
      const list = data?.data?.directions ?? [];
      setDirection(list.find((d) => d.from === from && d.to === to) ?? list[0] ?? null);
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

/** A file stored by POST /send-money/documents; its id goes with the transfer. */
export interface UploadedDocument {
  id: string;
  purpose: string;
  kind: string | null;
  number: string | null;
  fileName: string;
  mimeType: string;
  size: number;
  transferId: string | null;
  uploadedAt: string;
}

export type DocumentPurpose = "SUPPORTING" | "PROOF_OF_PAYMENT";

/** The API's limits for /send-money/documents, checked before uploading too. */
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_TYPE_ERROR = "Upload a PDF, PNG or JPG file";
export const UPLOAD_SIZE_ERROR = "The file must be 5MB or smaller";

/** The same message the API gives, for a file the drop area turned away. */
export const rejectionMessage = (codes: string[]) =>
  codes.includes("file-too-large") ? UPLOAD_SIZE_ERROR : UPLOAD_TYPE_ERROR;

/**
 * Uploads (saves) one document. Multipart: file + purpose, plus the kind and
 * number for a supporting document (the response echoes them back).
 */
export async function uploadSendMoneyDocument(
  file: File,
  purpose: DocumentPurpose = "SUPPORTING",
  details?: { kind: string; number: string }
) {
  const body = new FormData();
  body.append("file", file);
  body.append("purpose", purpose);
  if (details) {
    body.append("kind", details.kind);
    body.append("number", details.number);
  }
  const { data } = await axios.post<{ data: UploadedDocument }>("/send-money/documents", body);
  return data.data;
}

/** Removes an uploaded document (DELETE /send-money/documents/:id). */
export async function deleteSendMoneyDocument(id: string) {
  await axios.delete(`/send-money/documents/${id}`);
}
