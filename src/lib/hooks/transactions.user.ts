import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";
import useAxios from "./useAxios";
import { sanitizedQueryParams, sanitizeURL } from "../utils";
import { fetchAdminCurrencyTransactions, fetchAdminTransactionsByAccountNumber, fetchAllAccountTransactions, fetchIssuedAccountTransactions, fetchOwnerAccountTransactionsList, fetchPayoutCurrencyTransactions, fetchTransactionsByAccountNumber, fetchUserAllTransactions, fetchUserBusinessTransactions, fetchUserCurrencyTransactions, fetchUserDefaultTransactions, fetchUserIssuedAccountTransactions, fetchUserPayoutTransactions, fetchUserTransactions } from "@/lib/api/transactions";
import type { Meta, TransactionType } from "./transactions.types";

interface ITrx extends IParams {
  id?: string;
  queryAccountType?: string;
}

export function useUserTransactions(
  id: string = "",
  currency: string = "EUR",
  customParams: IParams = {}
) {
  const path = id
    ? `${id}/transactions?currency=${currency}`
    : `transactions?currency=${currency}`;
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserTransactions(path, config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, transactions: data || [], meta, revalidate };
}

export function useUserDefaultTransactions(customParams: ITrx = {}) {
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserDefaultTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, transactions: data || [], meta, revalidate };
}

export function useUserCurrencyTransactions(
  customParams: ITrx = {},
  currency: string
) {
  const {
    data,
    meta,
    loading: boolean,
    queryFn: revalidate,
  } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserCurrencyTransactions(currency, config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading: boolean, transactions: data || [], meta, revalidate };
}

export function useUserAccountTransactionsByCurrency(
  customParams: ITrx = {},
  currency: "EUR" | "GBP" | "USD"
) {
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<TransactionType[], Meta>({
    request: (config) =>
      currency === "EUR" ? fetchUserDefaultTransactions(config) : fetchUserCurrencyTransactions(currency, config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams), currency],
  });

  return { loading, transactions: data || [], meta, revalidate };
}

export function useOwnerAccountTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchOwnerAccountTransactionsList(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function useIssuedAccountTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchIssuedAccountTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function usePayoutCurrencyTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchPayoutCurrencyTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function useAllAccountTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchAllAccountTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

// Customer-side transaction hooks
export function useUserBusinessTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserBusinessTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function useUserIssuedAccountTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserIssuedAccountTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function useUserAllTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn: revalidate } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserAllTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  return { loading, transactions: data || [], meta, revalidate };
}

export function useAdminGetCurrencyTransactions(
  customParams: ITrx = {},
  id: string,
  symbol: string,
  _queryAccountType?: string
) {
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchAdminCurrencyTransactions(id, symbol, config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, transactions: data || [], meta, revalidate };
}

export function useUserPayoutTransactions(customParams: ITrx = {}) {
  const { data, meta, loading, queryFn } = useAxios<TransactionType[], Meta>({
    request: (config) => fetchUserPayoutTransactions(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, transactions: data || [], meta, revalidate: queryFn };
}

export function useTransactionsByIBAN(iban: string, customParams: ITrx = {}) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.currencyCode && { currencyCode: customParams.currencyCode }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams.limit, customParams.page, customParams.date, customParams.status, customParams.currencyCode, customParams.search]);

  async function fetchTrx() {
    if (!iban) return;
    setLoading(true);
    const params = new URLSearchParams(obj as Record<string, string>);

    try {
      const { data } = await fetchAdminTransactionsByAccountNumber(iban, { params });

      setTransactions(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchTrx();

  useEffect(() => {
    fetchTrx();

    return () => {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iban, obj]);

  return { loading, transactions, meta, revalidate };
}

export function useUserTransactionsByIBAN(
  iban: string,
  customParams: ITrx = {}
) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.currencyCode && { currencyCode: customParams.currencyCode }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams.limit, customParams.page, customParams.date, customParams.status, customParams.currencyCode, customParams.search]);

  async function fetchTrx() {
    if (!iban) return;
    setLoading(true);
    const params = new URLSearchParams(obj as Record<string, string>);

    try {
      const { data } = await fetchTransactionsByAccountNumber(iban, { params });

      setTransactions(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchTrx();

  useEffect(() => {
    fetchTrx();

    return () => {};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iban, obj]);

  return { loading, transactions, meta, revalidate };
}
