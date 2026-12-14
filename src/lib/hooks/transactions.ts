import { useState, useEffect, useMemo } from "react";
import { BusinessData } from "./businesses";
import { IParams } from "@/lib/schema";
import useAxios from "./useAxios";
import { sanitizedQueryParams, sanitizeURL, downloadFileFromUrl } from "../utils";
import { exportAccountTransactionsFile, exportAllAccountTransactionsFile, exportCompanyAccountTransactionsFile, exportIssuedAccountTransactionsByIdFile, exportIssuedAccountTransactionsFile, exportOwnerAccountTransactionsFile, exportPayoutAccountTransactionsFile, exportPayoutTransactionsFile, exportUserAllTransactionsFile, exportUserBusinessTransactionsFile, exportUserIssuedAccountTransactionsFile, exportUserPayoutTransactionsFile, fetchAdminAccountTransactions, fetchAdminCurrencyTransactions, fetchAdminPayoutTransactions, fetchAdminTransactionData, fetchAdminTransactionsByAccountNumber, fetchAllAccountTransactions, fetchBusinessTransactions, fetchCompanyAccountTransactions, fetchCurrencyAccountTransactions, fetchGbpTransactions, fetchIssuedAccountTransactions, fetchOwnerAccountTransactions, fetchOwnerAccountTransactionsList, fetchPayoutAccountTransactions, fetchPayoutCurrencyTransactions, fetchTransactionData, fetchTransactionsByAccountNumber, fetchUsdTransactions, fetchUserAllTransactions, fetchUserBusinessTransactions, fetchUserCurrencyTransactions, fetchUserDefaultTransactions, fetchUserIssuedAccountTransactions, fetchUserPayoutTransactions, fetchUserTransactions } from "@/lib/api/transactions";


export function useTransactions(id: string = "", customParams: IParams = {}) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchTrx() {
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.search && {
        search: customParams.search,
      }),
    };

    const params = new URLSearchParams(queryParams as Record<string, string>);
    try {
      setLoading(true);
      const path = id ? `${id}/transactions` : "transactions";

      const { data } = await fetchAdminAccountTransactions(path, {
        params,
      });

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    customParams.date,
    customParams.limit,
    customParams.status,
    customParams.endDate,
    customParams.type,
    customParams.senderName,
    customParams.recipientName,
    customParams.recipientIban,
    customParams.page,
    customParams.search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function useSingleTransactions(
  id: string = "",
  customParams: IParams = {}
) {
  const [transaction, setTransaction] = useState<TransactionType | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  console.log("Custom params for single transaction:", customParams);

  async function fetchTrx() {
    console.log("Fetching single transaction with ID:", id);
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.currency && { currency: customParams.currency }),
    };

    const params = new URLSearchParams(queryParams as Record<string, string>);
    try {
      setLoading(true);
      // const path = id ? `${id}/transactions` : "transactions";

      const { data } = await fetchTransactionData(id, {
        params,
      });

      setTransaction(data.data);
      setMeta(data.meta);
    } catch (error) {
      setTransaction(null);
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchTrx();

  useEffect(() => {
    fetchTrx();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return { loading, transaction, meta, revalidate };
}

export function useSingleCompanyTransactions(
  trxId: string = "",
  customParams: IParams = {}
) {
  const [transaction, setTransaction] = useState<TransactionType | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchTrx() {
    if (!trxId) {
      setLoading(false);
      return;
    }
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
    };

    const params = new URLSearchParams(queryParams as Record<string, string>);
    try {
      setLoading(true);

      const { data } = await fetchAdminTransactionData(trxId, {
          params,
        });

      setTransaction(data.data);
      setMeta(data.meta);
    } catch (error) {
      setTransaction(null);
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchTrx();

  useEffect(() => {
    fetchTrx();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trxId]);

  return { loading, transaction, meta, revalidate };
}

export function useBusinessTransactions(
  id: string = "",
  customParams: IParams = {}
) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<BusinessTrxMeta | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.not && { not: customParams.not }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
    };
  }, [customParams]);

  const {
    limit,
    page,
    date,
    endDate,
    status,
    type,
    recipientIban,
    recipientName,
    senderName,
    not,
  } = obj;

  async function fetchTrx() {
    const params = new URLSearchParams(obj as Record<string, string>);
    try {
      setLoading(true);
      // const path = id ? `` : "transactions";

      const { data } = await fetchBusinessTransactions(id, {
          params,
        });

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    limit,
    page,
    date,
    endDate,
    status,
    type,
    recipientIban,
    recipientName,
    senderName,
    not,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function useBusinessAccountTransactions(
  id: string = "",
  customParams: IParams = {},
  enabled: boolean = true
) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(false);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.not && { not: customParams.not }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.search && { search: customParams.search }),
      ...(customParams.currencyCode && { currencyCode: customParams.currencyCode }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.accountType && { accountType: customParams.accountType }),
    };
  }, [customParams]);

  const {
    limit,
    page,
    date,
    endDate,
    status,
    type,
    accountType,
    recipientIban,
    recipientName,
    senderName,
    not,
    search,
    currencyCode,
  } = obj;

  async function fetchTrx() {
    if (!enabled || !id) return;
    const params = new URLSearchParams(obj as Record<string, string>);
    try {
      setLoading(true);

      if ((accountType === "ISSUED_ACCOUNT" || accountType === "PAYOUT_ACCOUNT") && currencyCode != 'EUR') {
        // Add any specific logic for ISSUED_ACCOUNT type here
        const { data } = await fetchCurrencyAccountTransactions(id, currencyCode, { params });

        setTransactions(data.data);
        setMeta(data.meta);
      } else {

        const { data } = await fetchCompanyAccountTransactions(id, { params });

        setTransactions(data.data);
        setMeta(data.meta);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchTrx();

  useEffect(() => {
    if (!enabled || !id) return;
    fetchTrx();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabled,
    limit,
    page,
    date,
    endDate,
    status,
    type,
    currencyCode,
    recipientIban,
    recipientName,
    senderName,
    not,
    id,
    search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function usePayoutAccountTransactions(
  id: string = "",
  customParams: IParams = {},
  enabled: boolean = true
) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(false);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.not && { not: customParams.not }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.search && { search: customParams.search }),
      ...(customParams.currencyCode && { currencyCode: customParams.currencyCode }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
    };
  }, [customParams]);

  const {
    limit,
    page,
    date,
    endDate,
    status,
    type,
    recipientIban,
    recipientName,
    senderName,
    not,
    search,
    currencyCode,
  } = obj;

  async function fetchTrx() {
    if (!enabled || !id) return;
    const params = new URLSearchParams(obj as Record<string, string>);
    try {
      setLoading(true);

      const { data } = await fetchPayoutAccountTransactions(id, { params });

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
    if (!enabled || !id) return;
    fetchTrx();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabled,
    limit,
    page,
    date,
    endDate,
    status,
    type,
    currencyCode,
    recipientIban,
    recipientName,
    senderName,
    not,
    id,
    search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function useDefaultAccountTransactions(customParams: IParams = {}) {
  console.log({ param: customParams });
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  // const obj = useMemo(() => {
  //   return {
  //     ...(customParams.limit && { limit: customParams.limit }),
  //     ...(customParams.not && { not: customParams.not }),
  //     ...(customParams.page && { page: customParams.page }),
  //     ...(customParams.date && { date: customParams.date }),
  //     ...(customParams.endDate && { endDate: customParams.endDate }),
  //     ...(customParams.status && { status: customParams.status }),
  //     ...(customParams.endDate && { endDate: customParams.endDate }),
  //     ...(customParams.type && { type: customParams.type }),
  //     ...(customParams.recipientIban && {
  //       recipientIban: customParams.recipientIban,
  //     }),
  //     ...(customParams.recipientName && {
  //       recipientName: customParams.recipientName,
  //     }),
  //     ...(customParams.senderName && { senderName: customParams.senderName }),
  //     ...(customParams.search && { search: customParams.search }),
  //   };
  // }, [customParams]);

  // const {
  //   limit,
  //   page,
  //   date,
  //   endDate,
  //   status,
  //   type,
  //   recipientIban,
  //   recipientName,
  //   senderName,
  //   not,
  //   search,
  // } = obj;

  async function fetchTrx() {
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.search && { search: customParams.search }),
    };

    // {{account-srv}}/v1/admin/accounts/payout/trx

    const params = new URLSearchParams(queryParams as Record<string, string>);
    try {
      setLoading(true);

      const { data } = await fetchOwnerAccountTransactions({ params });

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    customParams.limit,
    customParams.page,
    customParams.date,
    customParams.endDate,
    customParams.status,
    customParams.type,
    customParams.recipientIban,
    customParams.recipientName,
    customParams.senderName,
    customParams.not,
    customParams.search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function useDefaultAccountTransactionsGBP(customParams: IParams = {}) {
  console.log(customParams);
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchTrx() {
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.beneficiaryName && {
        beneficiaryName: customParams.beneficiaryName,
      }),
      ...(customParams.recipientIban && {
        beneficiaryAccountNumber: customParams.recipientIban,
      }),
      ...(customParams.search && { search: customParams.search }),
    };

    const params = new URLSearchParams(queryParams as Record<string, string>);
    try {
      setLoading(true);

      const { data } = await fetchGbpTransactions({
        params,
      });

      console.log(data);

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    customParams.limit,
    customParams.page,
    customParams.date,
    customParams.endDate,
    customParams.status,
    customParams.type,
    customParams.recipientIban,
    customParams.beneficiaryName,
    customParams.senderName,
    customParams.not,
    customParams.search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function useDefaultAccountTransactionsUSD(customParams: IParams = {}) {
  console.log(customParams);
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchTrx() {
    const queryParams = {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.beneficiaryName && {
        beneficiaryName: customParams.beneficiaryName,
      }),
      ...(customParams.recipientIban && {
        beneficiaryAccountNumber: customParams.recipientIban,
      }),
      ...(customParams.search && { search: customParams.search }),
    };

    const params = new URLSearchParams(queryParams as Record<string, string>);
    console.log({ params });
    try {
      setLoading(true);

      const { data } = await fetchUsdTransactions({
        params,
      });

      console.log(data);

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    customParams.limit,
    customParams.page,
    customParams.date,
    customParams.endDate,
    customParams.status,
    customParams.type,
    customParams.recipientIban,
    customParams.beneficiaryName,
    customParams.senderName,
    customParams.not,
    customParams.search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export function usePayoutTransactions(customParams: IParams = {}) {
  const [transactions, setTransactions] = useState<TransactionType[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.not && { not: customParams.not }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.recipientIban && {
        recipientIban: customParams.recipientIban,
      }),
      ...(customParams.recipientName && {
        recipientName: customParams.recipientName,
      }),
      ...(customParams.senderName && { senderName: customParams.senderName }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    page,
    date,
    endDate,
    status,
    type,
    recipientIban,
    recipientName,
    senderName,
    not,
    search,
  } = obj;

  async function fetchTrx() {
    // {{account-srv}}/v1/admin/accounts/payout/trx
    const params = new URLSearchParams(obj as Record<string, string>);

    try {
      setLoading(true);

      const { data } = await fetchAdminPayoutTransactions({
        params,
      });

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

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    limit,
    page,
    date,
    endDate,
    status,
    type,
    recipientIban,
    recipientName,
    senderName,
    not,
    search,
  ]);

  return { loading, transactions, meta, revalidate };
}

export interface BusinessTrxMeta {
  out: number;
  total: number;
  in: number;
  hva: Hva;
}

export interface Hva {
  accountName: string;
  amount: number;
}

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

export interface TrxData {
  id: string;
  type: "DEBIT" | "CREDIT";
  senderIban: string;
  recipientIban: string;
  recipientBic: string;
  recipientBankAddress: string;
  recipientBankCountry: string;
  amount: number;
  reference: string;
  centrolinkRef: string;
  status: "PENDING";
  createdAt: Date;
}

export interface Untitled1 {
  transactions: TransactionType[];
  meta: Meta;
}

export interface Meta {
  out: number;
  total: number;
  in: number;
  totalAmount: number;
}

export interface Inquiry {
  id: string;
  type: "QUERY" | "RECALL" | "TRACE";
}

export interface TransactionType {
  id: string;
  accessId: string;
  senderIban: string;
  beneficiaryName: string;
  beneficiaryAccountNumber: string;
  beneficiaryWalletId: string;
  senderWalletId: string;
  beneficiarySortCode: string;
  beneficiaryInstitutionName: string;
  beneficiaryAddress: string;
  senderAccountNumber: string;
  senderSortCode: string;
  currencyType: string;
  currency?: string;
  senderName: string;
  senderAccountIban: string;
  senderBic: string;
  recipientIban: string;
  recipientBic: string;
  recipientBankAddress: string;
  recipientBankCountry: string;
  recipientName: string;
  amount: number;
  reference: string;
  centrolinkRef: string;
  status: "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED";
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  dpsId: number;
  destinationFirstName: string;
  destinationLastName: string;
  senderInstitutionName?: string;
  rejectionReason?: string;
  intermediary?: string;
  type: "DEBIT" | "CREDIT";
  company: BusinessData;
  narration?: string;
  Inquiries?: Inquiry[];
  accountId: string | null;
  companyAccountId: string | null;
  payoutAccountId: string | null;
  staging: "TEST" | "LIVE";
}

interface ExportResult {
  url: string;
  key: string;
  filename: string;
  expiresInSeconds: number;
}

async function openExportUrl(promise: Promise<{ data: { data: ExportResult } }>) {
  const { data } = await promise;
  await downloadFileFromUrl(data.data.url, data.data.filename || "export");
}

export function exportOwnerAccountTransactions(params: IParams) {
  return openExportUrl(
    exportOwnerAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportIssuedAccountTransactions(params: IParams) {
  return openExportUrl(
    exportIssuedAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportPayoutTransactions(params: IParams) {
  return openExportUrl(
    exportPayoutTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAllAccountTransactions(params: IParams) {
  return openExportUrl(
    exportAllAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

// Customer-side export functions
export function exportUserBusinessTransactions(params: IParams) {
  return openExportUrl(
    exportUserBusinessTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserIssuedAccountTransactions(params: IParams) {
  return openExportUrl(
    exportUserIssuedAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserPayoutTransactions(params: IParams) {
  return openExportUrl(
    exportUserPayoutTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserAllTransactions(params: IParams) {
  return openExportUrl(
    exportUserAllTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportSingleUserAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminSingleAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportCompanyAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminPayoutAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportPayoutAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminIssuedAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportIssuedAccountTransactionsByIdFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}
