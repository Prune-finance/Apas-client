import { BankCheckState } from "./types";

/** The check isn't done, or it failed: the beneficiary can't be saved yet. */
export const bankCheckBlocks = (check: BankCheckState) =>
  check.status === "validating" || check.status === "invalid";
