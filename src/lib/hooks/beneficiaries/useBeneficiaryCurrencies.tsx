"use client";
import styles from "@/components/beneficiaries/styles/styles.module.scss";
import CountryFlag from "@/ui/components/CountryFlag/index";
import { useEffect, useMemo, useState } from "react";
import { currencyFlagCode } from "@/ui/components/CountryFlag/index";
import { fetchBeneficiaryCurrencies } from "@/lib/api/beneficiaries";
import { BeneficiaryCurrency } from "@/lib/data/beneficiaries/types";

// fetched once per page load and shared by the page, filter and Add modal
let cache: Promise<BeneficiaryCurrency[]> | null = null;

function loadReceiveCurrencies(): Promise<BeneficiaryCurrency[]> {
  if (!cache) {
    cache = fetchBeneficiaryCurrencies()
      .then(({ data }) => {
        const list = Array.isArray(data?.data?.receive)
          ? data.data.receive
          : [];
        return (list as Record<string, unknown>[])
          .map((c) => ({
            code: typeof c.code === "string" ? c.code.toUpperCase() : "",
            name: typeof c.name === "string" ? c.name : "",
            symbol: typeof c.symbol === "string" ? c.symbol : "",
            countryCode:
              typeof c.countryCode === "string" ? c.countryCode : null,
          }))
          .filter((c) => c.code);
      })
      .catch((err) => {
        cache = null; // let the next mount try again
        throw err;
      });
  }
  return cache;
}

/**
 * The currencies a beneficiary can be added in: the `receive` list of
 * /send-money/currencies (beneficiaries are only paid, never paid from).
 */
export function useBeneficiaryCurrencies() {
  const [currencies, setCurrencies] = useState<BeneficiaryCurrency[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadReceiveCurrencies()
      .then((list) => !cancelled && setCurrencies(list))
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const picker = useMemo(() => {
    const byCode = new Map(currencies.map((c) => [c.code, c]));
    const flagCode = (code: string) =>
      currencyFlagCode(code, byCode.get(code)?.countryCode);
    return {
      codes: currencies.map((c) => c.code),
      options: currencies.map((c) => ({ value: c.code, label: c.code })),
      flagCode,
      /** flag, code and the currency's name in the dropdown */
      renderOption: ({
        option,
      }: {
        option: { value: string; label: string };
      }) => (
        <span className={styles.currencyOption}>
          <CountryFlag code={flagCode(option.value)} size={18} round />
          {option.label}
          {byCode.get(option.value)?.name && (
            <span className={styles.currencyName}>
              {byCode.get(option.value)!.name}
            </span>
          )}
        </span>
      ),
    };
  }, [currencies]);

  return { currencies, loading, error, ...picker };
}
