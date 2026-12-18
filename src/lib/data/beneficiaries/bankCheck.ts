import { BankCheckState } from "./types";

/**
 * The check isn't done, or it failed: the beneficiary can't be saved yet.
 * If it's still waiting for typing to stop, Save starts it now (its loader
 * shows), and the next Save goes through once it passes.
 */
export const bankCheckBlocks = (check: BankCheckState) => {
  if (check.status === "waiting") check.checkNow?.();
  return check.status === "waiting" || check.status === "validating" || check.status === "invalid";
};
