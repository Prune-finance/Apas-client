import { isAxiosError } from "axios";
import createAxiosInstance, { BASEURL } from "@/lib/axios";

/**
 * One API client per backend service (base URLs from .env, see lib/axios.ts).
 * Every request goes through these; the calls themselves live in each
 * domain file in src/lib/api (e.g. lib/api/send-money.ts).
 */
export const authApi = createAxiosInstance("auth"); // NEXT_PUBLIC_SERVER_URL
export const accountsApi = createAxiosInstance("accounts"); // NEXT_PUBLIC_ACCOUNTS_URL (v1)
export const payoutsApi = createAxiosInstance("payouts"); // NEXT_PUBLIC_PAYOUT_URL
export const questionnaireApi = createAxiosInstance("questionnaire"); // NEXT_PUBLIC_QUESTIONNAIRE_URL
export const sendMoneyApi = createAxiosInstance("sendMoney"); // accounts service, v2
export const teamApi = createAxiosInstance("team"); // auth service, v2 (/team/*, business users)

/**
 * Rates lives on the accounts service under /v2/rates (the accounts base URL is /v1).
 * 401 = not signed in as an admin: send them to sign in, then back to this page.
 */
export const ratesApi = createAxiosInstance("accounts");
ratesApi.defaults.baseURL = `${(BASEURL.accounts ?? "").replace(/\/v\d+\/?$/, "")}/v2/rates`;
ratesApi.interceptors.response.use(undefined, (error) => {
  if (
    isAxiosError(error) &&
    error.response?.status === 401 &&
    typeof window !== "undefined"
  ) {
    const back = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.href = `/auth/admin/login?redirect=${back}`;
  }
  return Promise.reject(error);
});

/** A value put into a URL path or query, e.g. an id or a query string. */
export type PathPart =
  string | number | boolean | URLSearchParams | null | undefined;

/**
 * Dashboard home (/v2/dashboard/*): the user's own token, like Send Money.
 * 401 = token missing or expired: send them to sign in, then back here.
 */
export const dashboardApi = createAxiosInstance("sendMoney");
dashboardApi.interceptors.response.use(undefined, (error) => {
  if (
    isAxiosError(error) &&
    error.response?.status === 401 &&
    typeof window !== "undefined" &&
    !window.location.pathname.startsWith("/auth")
  ) {
    const back = encodeURIComponent(
      window.location.pathname + window.location.search,
    );
    window.location.href = `/auth/login?redirect=${back}`;
  }
  return Promise.reject(error);
});
