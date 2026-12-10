import { useEffect, useRef, useState } from "react";
import axios from "axios";
import createAxiosInstance from "@/lib/axios";
import { parseError } from "@/lib/actions/auth";
import type { AccountKey, AccountValues } from "./beneficiaryForm";

// POST /accounts/validate/dashboard (accounts service, v1): checks the
// beneficiary's bank details and returns the bank they belong to.
const api = createAxiosInstance("accounts");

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

/**
 * Which details are sent for the currency and payment method:
 * EUR → the IBAN (the BIC is optional), GBP sort code → account number + sort code.
 * Other currencies and methods aren't validated.
 */
export type BankScheme = "IBAN" | "SORT_CODE";

export const bankSchemeFor = (currency: string, methodId: string): BankScheme | null =>
  currency === "EUR" && methodId === "iban"
    ? "IBAN"
    : currency === "GBP" && methodId === "sortCode"
      ? "SORT_CODE"
      : null;

/** The fields that start the check, where its loader / tick is shown. */
export const BANK_TRIGGER: Record<BankScheme, AccountKey> = {
  IBAN: "iban",
  SORT_CODE: "accountNumber",
};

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
  /** errors from the API, on the form field they belong to */
  fieldErrors: Partial<Record<AccountKey, string>>;
  /** an error not tied to one field */
  message: string | null;
};

const IDLE: BankCheck = { status: "idle", bank: null, fieldErrors: {}, message: null };

// "body.iban" → the form field it belongs to
const FIELD_OF: Record<string, AccountKey> = {
  "body.bic": "swiftBic",
  "body.sortCode": "sortCode",
  "body.iban": "iban",
  "body.accountNumber": "accountNumber",
};

/**
 * Validates the beneficiary bank as it's typed (after a short pause):
 * EUR once the IBAN looks complete (with the BIC if one was given),
 * GBP once the account number and sort code are complete.
 */
export function useBeneficiaryBank(currency: string, methodId: string, account: AccountValues) {
  const scheme = bankSchemeFor(currency, methodId);
  const [check, setCheck] = useState<BankCheck>(IDLE);
  const request = useRef(0);

  const iban = clean(account.iban);
  const bic = clean(account.swiftBic);
  const accountNumber = clean(account.accountNumber);
  const sortCode = clean(account.sortCode);

  // what's sent, once the details are long enough to check
  const body =
    scheme === "IBAN"
      ? iban.length >= 15
        ? { currency, iban, ...(bic ? { bic } : {}) }
        : null
      : scheme === "SORT_CODE"
        ? /^\d{8}$/.test(accountNumber) && /^\d{6}$/.test(sortCode)
          ? { currency, accountNumber, sortCode }
          : null
        : null;
  const bodyKey = body ? JSON.stringify(body) : "";

  useEffect(() => {
    const id = ++request.current;
    if (!scheme || !bodyKey) {
      setCheck(IDLE);
      return;
    }
    setCheck({ ...IDLE, status: "validating" });

    const timer = setTimeout(async () => {
      try {
        const sent = JSON.parse(bodyKey) as { iban?: string; bic?: string };
        const { data } = await api.post<{ data: EurResult | GbpResult }>(
          "/accounts/validate/dashboard",
          sent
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
                  bic: r.swiftCodes || sent.bic || "",
                  iban: sent.iban ?? "",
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
        const hasFieldError = Object.keys(fieldErrors).length > 0;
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
  }, [scheme, bodyKey]);

  return { scheme, ...check };
}
