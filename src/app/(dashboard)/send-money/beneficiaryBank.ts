import { useEffect, useRef, useState } from "react";
import axios from "axios";
import createAxiosInstance from "@/lib/axios";
import { parseError } from "@/lib/actions/auth";

// POST /accounts/validate/dashboard (accounts service, v2): checks the
// beneficiary's bank details and returns the bank they belong to.
const api = createAxiosInstance("sendMoney");

/** Bank found from the beneficiary details (Figma 16007:181884). */
export type ResolvedBank = {
  name: string;
  address: string;
  /** payment rail, e.g. "SEPA" (EUR) */
  rail: string;
  bic: string;
  iban: string;
  /** the bank's country, e.g. "DE" */
  countryCode: string;
};

/** Which details each currency is validated with. Others aren't validated. */
export type BankScheme = "IBAN" | "SORT_CODE";

export const bankSchemeFor = (currency: string): BankScheme | null =>
  currency === "EUR" ? "IBAN" : currency === "GBP" ? "SORT_CODE" : null;

/** Field labels for the two beneficiary bank inputs. */
export const bankLabels = (scheme: BankScheme | null) =>
  scheme === "IBAN"
    ? { code: "SWIFT/BIC", account: "IBAN" }
    : scheme === "SORT_CODE"
      ? { code: "Sort code", account: "Beneficiary account number" }
      : { code: "SWIFT/BIC or routing number", account: "Beneficiary account number" };

type EurResult = {
  swiftCodes: string;
  bankName: string;
  bankBranch: string;
  address: string;
  city: string;
  state: string;
  country: string;
  countryCode: string;
  zipCode: string;
  supportPaymentMethod: string;
};

type GbpResult = {
  bankBic: string;
  iban: string;
  accountSortCode: string;
  accountNumber: string;
  bankName: string;
  bankTown: string;
  bankAddress: string;
};

const join = (...parts: (string | undefined | null)[]) =>
  parts.map((p) => p?.trim()).filter(Boolean).join(", ");

const clean = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();

export type BankCheck = {
  status: "idle" | "validating" | "valid" | "invalid";
  bank: ResolvedBank | null;
  /** errors for the code field (BIC / sort code) and the account field (IBAN / account number) */
  fieldErrors: { code?: string; account?: string };
  /** an error not tied to one field */
  message: string | null;
};

const IDLE: BankCheck = { status: "idle", bank: null, fieldErrors: {}, message: null };

// "body.iban" → which input it belongs to
const FIELD_OF: Record<string, "code" | "account"> = {
  "body.bic": "code",
  "body.sortCode": "code",
  "body.iban": "account",
  "body.accountNumber": "account",
};

/**
 * Validates the beneficiary bank as it's typed (after a short pause), for
 * EUR (IBAN + BIC) and GBP (account number + sort code).
 */
export function useBeneficiaryBank(currency: string, code: string, account: string) {
  const scheme = bankSchemeFor(currency);
  const [check, setCheck] = useState<BankCheck>(IDLE);
  const request = useRef(0);

  const codeValue = clean(code);
  const accountValue = clean(account);

  useEffect(() => {
    const id = ++request.current;
    if (!scheme || !codeValue || !accountValue) {
      setCheck(IDLE);
      return;
    }
    setCheck({ ...IDLE, status: "validating" });

    const timer = setTimeout(async () => {
      try {
        const body =
          scheme === "IBAN"
            ? { currency, iban: accountValue, bic: codeValue }
            : { currency, accountNumber: accountValue, sortCode: codeValue };
        const { data } = await api.post<{ data: EurResult | GbpResult }>(
          "/accounts/validate/dashboard",
          body
        );
        if (id !== request.current) return;

        const bank: ResolvedBank =
          scheme === "IBAN"
            ? (() => {
                const r = data.data as EurResult;
                return {
                  name: r.bankName,
                  address: join(r.bankBranch, r.address, r.city, r.state, r.zipCode, r.country),
                  rail: r.supportPaymentMethod ?? "",
                  bic: r.swiftCodes || codeValue,
                  iban: accountValue,
                  countryCode: r.countryCode ?? "",
                };
              })()
            : (() => {
                const r = data.data as GbpResult;
                return {
                  name: r.bankName,
                  address: r.bankAddress || r.bankTown || "",
                  rail: "",
                  bic: r.bankBic ?? "",
                  iban: r.iban ?? "",
                  countryCode: "GB",
                };
              })();
        setCheck({ status: "valid", bank, fieldErrors: {}, message: null });
      } catch (err) {
        if (id !== request.current) return;
        const issues =
          axios.isAxiosError(err) &&
          ((err.response?.data as { issues?: { field?: string; message?: string }[] })?.issues ??
            []);
        const fieldErrors: BankCheck["fieldErrors"] = {};
        const loose: string[] = [];
        (issues || []).forEach((i) => {
          const field = i.field ? FIELD_OF[i.field] : undefined;
          if (!i.message) return;
          if (field) fieldErrors[field] ??= i.message;
          else loose.push(i.message);
        });
        const hasFieldError = !!(fieldErrors.code || fieldErrors.account);
        setCheck({
          status: "invalid",
          bank: null,
          fieldErrors,
          // e.g. "Please provide account number and sort code"
          message: loose.length
            ? loose.join(". ")
            : hasFieldError
              ? null
              : parseError(err) || "We couldn't verify these bank details",
        });
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [scheme, currency, codeValue, accountValue]);

  return { scheme, ...check };
}
