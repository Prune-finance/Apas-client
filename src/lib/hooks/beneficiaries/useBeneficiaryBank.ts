import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { parseError } from "@/lib/actions/auth";
import { validateBeneficiaryBank } from "@/lib/api/beneficiaries";
import { bankSchemeFor } from "@/lib/data/beneficiaries/accountFields";
import {
  AccountKey,
  AccountValues,
  BankCheck,
  EurResult,
  GbpResult,
  ResolvedBank,
} from "@/lib/data/beneficiaries/types";

const join = (...parts: (string | undefined | null)[]) =>
  parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(", ");

const clean = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();

const IDLE: BankCheck = {
  status: "idle",
  bank: null,
  fieldErrors: {},
  message: null,
};

// "body.iban" → the form field it belongs to
const FIELD_OF: Record<string, AccountKey> = {
  "body.bic": "swiftBic",
  "body.sortCode": "sortCode",
  "body.iban": "iban",
  "body.accountNumber": "accountNumber",
};

/**
 * Validates the beneficiary bank as it's typed (after a short pause):
 * EUR once the IBAN and the BIC look complete,
 * GBP once the account number and sort code are complete,
 * USD once the SWIFT/BIC and the account number (or else the IBAN) are complete.
 * A routing number in the USD code field isn't checked.
 */
export function useBeneficiaryBank(
  currency: string,
  methodId: string,
  account: AccountValues,
) {
  const scheme = bankSchemeFor(currency, methodId);
  const [check, setCheck] = useState<BankCheck>(IDLE);
  const request = useRef(0);

  const iban = clean(account.iban);
  const bic = clean(account.swiftBic);
  const accountNumber = clean(account.accountNumber);
  const sortCode = clean(account.sortCode);

  const bicOk = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(bic);
  // USD: the account number if there is one, else the IBAN
  const usdAccount = /^\d{4,17}$/.test(accountNumber)
    ? { accountNumber }
    : !accountNumber && iban.length >= 15
      ? { iban }
      : null;

  // what's sent, once the details are long enough to check
  const body =
    scheme === "SWIFT"
      ? bicOk && usdAccount
        ? { currency, bic, ...usdAccount }
        : null
      : scheme === "IBAN"
        ? iban.length >= 15 && bicOk
          ? { currency, iban, bic }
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
        // e.g. { currency: "EUR", iban: "DE89…", bic: "COBADEFFXXX" }
        const { data } = await validateBeneficiaryBank(
          sent as Record<string, string>,
        );
        if (id !== request.current) return;

        const bank: ResolvedBank =
          scheme === "SWIFT"
            ? (() => {
                // no USD sample yet: either shape is read
                const r = (data.data ?? {}) as Partial<EurResult & GbpResult>;
                return {
                  name: r.bankName ?? "",
                  address:
                    join(r.bankBranch, r.address, r.city, r.state, r.zipCode, r.country) ||
                    r.bankAddress ||
                    r.bankTown ||
                    "",
                  rail: r.supportPaymentMethod ?? "",
                  bic: r.swiftCodes || r.bankBic || sent.bic || "",
                  iban: r.iban || sent.iban || "",
                  countryCode: r.countryCode ?? "",
                };
              })()
            : scheme === "IBAN"
            ? (() => {
                const r = data.data as EurResult;
                return {
                  name: r.bankName,
                  address: join(
                    r.bankBranch,
                    r.address,
                    r.city,
                    r.state,
                    r.zipCode,
                    r.country,
                  ),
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
          ((
            err.response?.data as {
              issues?: { field?: string; message?: string }[];
            }
          )?.issues ??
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
