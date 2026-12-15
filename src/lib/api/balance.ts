import type { AxiosRequestConfig } from "axios";
import { accountsApi, PathPart } from "./clients";

/** GET /accounts/balances */
export const fetchBalances = (config?: AxiosRequestConfig) =>
  accountsApi.get("/accounts/balances", config);
