import type { Transfer, TransferRequest } from "./types";

type Key = keyof TransferRequest;

/**
 * Compares a value with how it was saved, by the new value's own keys (the
 * transfer may hold more), with "" and a missing value counting as null.
 */
function normalize(value: unknown, shape: unknown): unknown {
  if (value === undefined || value === "") return null;
  if (Array.isArray(value))
    return value.map((v, i) => normalize(v, Array.isArray(shape) ? shape[i] : undefined));
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    const keys =
      shape && typeof shape === "object" && !Array.isArray(shape)
        ? Object.keys(shape)
        : Object.keys(source);
    return Object.fromEntries(
      keys
        .sort()
        // "save" isn't part of the beneficiary's details
        .filter((k) => k !== "save")
        .map((k) => [k, normalize(source[k], (shape as Record<string, unknown> | undefined)?.[k])]),
    );
  }
  return value;
}

const same = (next: unknown, saved: unknown) =>
  JSON.stringify(normalize(next, next)) === JSON.stringify(normalize(saved, next));

/** The draft as it was saved, in the request's shape. */
const savedValue = (t: Transfer, key: Key): unknown =>
  key === "documents"
    ? (t.documents ?? []).map((d) => ({ id: d.id, kind: d.kind, number: d.number }))
    : t[key];

/**
 * PATCH /send-money/transfers/:id body: only what changed since the draft was
 * saved. The amount and its side go together, e.g. { amount: "700.00", fixedSide: "RECEIVE" }.
 * Empty when nothing changed.
 */
export function transferChanges(body: TransferRequest, saved: Transfer): Partial<TransferRequest> {
  const changes: Partial<Record<Key, unknown>> = {};
  (Object.keys(body) as Key[]).forEach((key) => {
    if (key === "amount" || key === "fixedSide") return;
    if (!same(body[key], savedValue(saved, key))) changes[key] = body[key];
  });
  if (Number(body.amount) !== Number(saved.amount) || body.fixedSide !== saved.fixedSide) {
    changes.amount = body.amount;
    changes.fixedSide = body.fixedSide;
  }
  return changes as Partial<TransferRequest>;
}
