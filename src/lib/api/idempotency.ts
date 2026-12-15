// Idempotency-Key for send-money actions that move money (submit, virtual-account,
// confirm-payment). Without the header the API answers 400.
//
// - Each button press gets a new key: call postIdempotent once per press.
// - The same key is reused only when that same request is retried here:
//   409 (still processing) and network failures (no answer, e.g. a timeout).
// - 422 for a key reused with a different body: a new key is made and the
//   request is sent again, once.
import { AxiosInstance, AxiosRequestConfig, isAxiosError } from "axios";

export const IDEMPOTENCY_HEADER = "Idempotency-Key";

/** A new key (UUID v4). crypto.randomUUID needs https or localhost; else a v4 from getRandomValues. */
export function newIdempotencyKey(): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  c?.getRandomValues
    ? c.getRandomValues(b)
    : b.forEach((_, i) => (b[i] = Math.floor(Math.random() * 256)));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** 409 retries: the request is still being processed (about 15s in all, at most). */
const PROCESSING_RETRIES = 6;
/** Retries after no answer at all (timeout, connection dropped). */
const NETWORK_RETRIES = 2;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retry-After in ms (seconds or an HTTP date), else a growing delay: 1s, 1.5s, 2s… up to 4s. */
function retryDelay(retryAfter: unknown, attempt: number) {
  if (typeof retryAfter === "string" && retryAfter.trim()) {
    const s = Number(retryAfter);
    if (Number.isFinite(s)) return Math.min(Math.max(s * 1000, 250), 10_000);
    const at = Date.parse(retryAfter);
    if (!Number.isNaN(at)) return Math.min(Math.max(at - Date.now(), 250), 10_000);
  }
  return Math.min(1000 + 500 * (attempt - 1), 4000);
}

/**
 * Whether a 422 is about the idempotency key (reused with a different body),
 * not an ordinary validation error. Only then is a new key made: resending a
 * request the API rejected (e.g. a wrong PIN) would count against the user.
 */
function isKeyMismatch(data: unknown) {
  const d = (data ?? {}) as Record<string, unknown>;
  const text = [d.message, d.error, d.code, d.errorCode]
    .map((v) => (Array.isArray(v) ? v.join(" ") : typeof v === "string" ? v : ""))
    .join(" ");
  return /idempot/i.test(text);
}

/**
 * POST with an Idempotency-Key. Call once per button press: the key is made
 * here (or passed in) and kept for this request's own retries.
 */
export async function postIdempotent<T>(
  client: AxiosInstance,
  url: string,
  body?: unknown,
  opts: { key?: string; config?: AxiosRequestConfig } = {},
) {
  let key = opts.key ?? newIdempotencyKey();
  let renewed = false;
  let processingRetries = 0;
  let networkRetries = 0;

  for (;;) {
    try {
      return await client.post<T>(url, body, {
        ...opts.config,
        headers: { ...opts.config?.headers, [IDEMPOTENCY_HEADER]: key },
      });
    } catch (err) {
      if (!isAxiosError(err) || err.code === "ERR_CANCELED") throw err;
      const status = err.response?.status;

      // still processing: the same request, the same key, shortly
      if (status === 409 && processingRetries < PROCESSING_RETRIES) {
        processingRetries++;
        await wait(retryDelay(err.response?.headers?.["retry-after"], processingRetries));
        continue;
      }
      // the key was used with a different body: a new key, once
      if (status === 422 && !renewed && isKeyMismatch(err.response?.data)) {
        renewed = true;
        key = newIdempotencyKey();
        continue;
      }
      // no answer: it may have gone through, so retry with the same key
      if (!err.response && networkRetries < NETWORK_RETRIES) {
        networkRetries++;
        await wait(retryDelay(undefined, networkRetries));
        continue;
      }
      throw err;
    }
  }
}
