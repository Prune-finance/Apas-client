import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";
import { fetchAdminAccountTransactions, fetchAdminPayoutTransactions, fetchAdminTransactionData, fetchBusinessTransactions, fetchCompanyAccountTransactions, fetchCurrencyAccountTransactions, fetchGbpTransactions, fetchOwnerAccountTransactions, fetchPayoutAccountTransactions, fetchTransactionData, fetchUsdTransactions } from "@/lib/api/transactions";
import type { BusinessTrxMeta, Meta, TransactionType } from "./transactions.types";

export * from "./transactions.types";
export * from "./transactions.user";
export * from "./transactions.export";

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
