import axios from "axios";
import createAxiosInstance from "@/lib/axios";
import { parseError } from "@/lib/actions/auth";

// The Send Money transaction PIN (same service as the rest of /send-money).
const api = createAxiosInstance("sendMoney");

/** The PIN and the reset code are both 6 digits. */
export const PIN_LENGTH = 6;
export const RESET_CODE_LENGTH = 6;

/** GET /send-money/pin (and what set/reset answer with). */
export interface PinStatus {
  isSet: boolean;
  lockedUntil: string | null;
  attemptsLeft: number | null;
}

export async function fetchPinStatus() {
  const { data } = await api.get<{ data: PinStatus }>("/send-money/pin");
  return data.data;
}

/** POST /send-money/pin: sets the first PIN. */
export async function setTransactionPin(pin: string) {
  const { data } = await api.post<{ data: PinStatus }>("/send-money/pin", { pin });
  return data.data;
}

export type PinResetRequest =
  | { kind: "sent"; email: string; expiresInSeconds: number; message: string }
  /** the user has no PIN yet: set one instead */
  | { kind: "notSet"; message: string };

/** POST /send-money/pin/reset/request: emails a code to reset the PIN. */
export async function requestPinReset(): Promise<PinResetRequest> {
  try {
    const { data } = await api.post<{
      message: string;
      data: { email: string; expiresInSeconds: number };
    }>("/send-money/pin/reset/request");
    return {
      kind: "sent",
      email: data.data?.email ?? "",
      expiresInSeconds: data.data?.expiresInSeconds ?? 0,
      message: data.message,
    };
  } catch (err) {
    // 400 "You haven't set a PIN yet. Set one instead."
    const message = parseError(err);
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 400 &&
      /haven.?t set a pin|set one instead/i.test(message)
    ) {
      return { kind: "notSet", message };
    }
    throw err;
  }
}

/** POST /send-money/pin/reset: the emailed code and the new PIN. */
export async function resetTransactionPin(otp: string, newPin: string) {
  const { data } = await api.post<{ data: PinStatus }>("/send-money/pin/reset", { otp, newPin });
  return data.data;
}

/**
 * The message to show for a failed PIN call. Validation errors carry the
 * reason in `issues` (e.g. "PIN is too easy to guess…"), not in `message`.
 */
export function pinErrorMessage(err: unknown, fallback = "Something went wrong. Try again.") {
  if (axios.isAxiosError(err)) {
    const issues = (err.response?.data as { issues?: unknown })?.issues;
    const fromIssues = Array.isArray(issues)
      ? issues
          .map((i) => (typeof i === "string" ? i : (i as { message?: string })?.message))
          .filter(Boolean)
      : [];
    if (fromIssues.length) return fromIssues.join(". ");
  }
  return parseError(err) || fallback;
}

/** Whether the API refused the PIN itself ("body.pin" / "body.newPin"), not e.g. the reset code. */
export function isPinFieldError(err: unknown) {
  if (!axios.isAxiosError(err)) return false;
  const issues = (err.response?.data as { issues?: unknown })?.issues;
  return (
    Array.isArray(issues) &&
    issues.some((i) => /(^|\.)(pin|newPin)$/.test((i as { field?: string })?.field ?? ""))
  );
}
