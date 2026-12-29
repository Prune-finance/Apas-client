import { BASEURL } from "@/lib/axios";

/** The Send Money API is the dev one (e.g. www.dev.….prunepayments.net). */
export function isDevApi() {
  try {
    const host = new URL(BASEURL.sendMoney ?? "").hostname;
    return host === "localhost" || /(^|\.)dev\./i.test(host);
  } catch {
    return false;
  }
}

/**
 * Whether a deposit may be simulated (POST /simulate-deposit): on dev only,
 * never on production. Not by Test / Live mode: Tier 1 businesses don't have it.
 */
export const canSimulateDeposit = () => isDevApi();
