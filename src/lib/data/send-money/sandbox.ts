/**
 * The sites "Simulate deposit" shows on: local and the dev dashboard only,
 * never production. Matched on the page's own address (origin).
 */
export const SIMULATE_ORIGINS = ["http://localhost:3000", "https://apas.dev.prunepayments.net"];

/** Whether this page is open on one of SIMULATE_ORIGINS (false on the server). */
export function canSimulateDeposit() {
  if (typeof window === "undefined") return false;
  return SIMULATE_ORIGINS.includes(window.location.origin);
}
