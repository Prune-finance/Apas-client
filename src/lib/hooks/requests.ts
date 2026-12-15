/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";
import { sanitizedQueryParams, sanitizeURL } from "../utils";
import useAxios from "./useAxios";
import { fetchAccountRequests, fetchAdminCurrencyAccountRequests, fetchAdminRequest, fetchAdminRequestList, fetchAdminRequests, fetchAdminTransactionRequests, fetchBusinessRequests, fetchCurrencyAccountRequests, fetchPayoutTransactionRequests, fetchRequestById } from "@/lib/api/requests";
import type { CurrencyRequest, IUserRequest, Meta, PayoutTransactionRequest, RequestData, RequestMeta } from "./requests.types";

export * from "./requests.types";
export * from "./requests.debit";

export function useRequests(customParams: IParams = {}, id: string = "") {
  const [requests, setRequests] = useState<RequestData[]>([]);
  const [meta, setMeta] = useState<RequestMeta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.firstName && {
        firstName: customParams.firstName,
      }),
      ...(customParams.lastName && {
        lastName: customParams.lastName,
      }),
      ...(customParams.country && { country: customParams.country }),
      ...(customParams.accountType && {
        accountType: customParams.accountType,
      }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    date,
    endDate,
    firstName,
    lastName,
    country,
    accountType,
    status,
    page,
    search,
  } = obj;

  async function fetchAccounts() {
    //  `${id}/requests`;: fetch all requests for a specific business
    setLoading(true);
    try {
      const path = id ? `business/${id}/requests` : "requests";
      // const status = query ? `?status=${query}` : "";
      const params = new URLSearchParams(obj as Record<string, string>);

      const { data } = await fetchAdminRequestList(path, {
        params,
      });

      setMeta(data.meta);
      setRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchAccounts();
  }

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    date,
    endDate,
    page,
    limit,
    lastName,
    firstName,
    country,
    accountType,
    status,
    search,
  ]);

  return { loading, requests, meta, revalidate };
}

export function useAllRequests(customParams: IParams = {}) {
  const [requests, setRequests] = useState<IUserRequest[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.type && { type: customParams.type.toUpperCase() }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.accountName && {
        accountName: customParams.accountName,
      }),
      ...(customParams.accountNumber && {
        accountNumber: customParams.accountNumber,
      }),
      ...(customParams.accountType && {
        accountType: customParams.accountType,
      }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    date,
    endDate,
    status,
    type,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  } = obj;

  async function fetchAccounts() {
    //  `${id}/requests`;: fetch all requests for a specific business
    setLoading(true);
    try {
      // const status = query ? `?status=${query}` : "";
      const params = new URLSearchParams(obj as Record<string, string>);

      const { data } = await fetchAdminRequests({
        params,
      });

      setMeta(data.meta);
      setRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchAccounts();
  }

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    limit,
    date,
    endDate,
    status,
    type,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  ]);

  return { loading, requests, meta, revalidate };
}

export function useCurrencyRequests(
  customParams: IParams = {},
  location: string
) {
  const [currencyRequests, setCurrencyRequests] = useState<CurrencyRequest[]>(
    []
  );
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.accountName && {
        accountName: customParams.accountName,
      }),
      ...(customParams.accountNumber && {
        accountNumber: customParams.accountNumber,
      }),
      ...(customParams.accountType && {
        accountType: customParams.accountType,
      }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    date,
    endDate,
    status,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  } = obj;

  async function fetchCurrencyRequest() {
    setLoading(true);
    try {
      const params = new URLSearchParams(obj as Record<string, string>);
      const { data } = await fetchAdminCurrencyAccountRequests(location, {
          params,
        });

      setMeta(data.meta);
      setCurrencyRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchCurrencyRequest();
  }

  useEffect(() => {
    fetchCurrencyRequest();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    limit,
    date,
    endDate,
    status,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  ]);

  return { loading, currencyRequests, meta, revalidate };
}

export function useBusinessCurrencyRequests(customParams: IParams = {}) {
  const [currencyRequests, setCurrencyRequests] = useState<CurrencyRequest[]>(
    []
  );
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.accountName && {
        accountName: customParams.accountName,
      }),
      ...(customParams.accountNumber && {
        accountNumber: customParams.accountNumber,
      }),
      ...(customParams.accountType && {
        accountType: customParams.accountType,
      }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    date,
    endDate,
    status,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  } = obj;

  async function fetchCurrencyRequest() {
    setLoading(true);
    try {
      const params = new URLSearchParams(obj as Record<string, string>);
      const { data } = await fetchCurrencyAccountRequests({
          params,
        });
      setMeta(data.meta);
      setCurrencyRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchCurrencyRequest();
  }

  useEffect(() => {
    fetchCurrencyRequest();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    limit,
    date,
    endDate,
    status,
    accountName,
    accountNumber,
    business,
    accountType,
    page,
    search,
  ]);

  return { loading, currencyRequests, meta, revalidate };
}

export function useAllCompanyRequests(
  businessId: string,
  customParams: IParams = {}
) {
  const [requests, setRequests] = useState<IUserRequest[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.type && { type: customParams.type.toUpperCase() }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.companyId && { companyId: customParams.companyId }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchAccounts() {
    //  `${id}/requests`;: fetch all requests for a specific business
    setLoading(true);
    try {
      const params = new URLSearchParams(obj as Record<string, string>);

      const { data } = await fetchBusinessRequests(businessId, {
          params,
        });

      setMeta(data.meta);
      setRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchAccounts();
  }

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    obj.date,
    obj.limit,
    obj.status,
    obj.type,
    obj.page,
    obj.companyId,
    obj.search,
  ]);

  return { loading, requests, meta, revalidate };
}

export function usePayoutTransactionRequests(customParams: IParams = {}) {
  const [requests, setRequests] = useState<PayoutTransactionRequest[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.not && { not: customParams.not }),
      ...(customParams.destinationBank && {
        bank: customParams.destinationBank,
      }),
      ...(customParams.destinationIban && {
        recipientIban: customParams.destinationIban,
      }),
      ...(customParams.beneficiaryName && {
        recipientName: customParams.beneficiaryName,
      }),
      ...(customParams.senderIban && { senderIban: customParams.senderIban }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const {
    limit,
    status,
    not,
    recipientIban,
    recipientName,
    senderIban,
    bank,
    date,
    endDate,
    page,
    search,
  } = obj;

  async function fetchAccounts() {
    setLoading(true);
    try {
      const params = new URLSearchParams(obj as Record<string, string>);

      const { data } = await fetchAdminTransactionRequests({
          params,
        });

      setMeta(data.meta);
      setRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchAccounts();
  }

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    limit,
    status,
    not,
    recipientIban,
    recipientName,
    senderIban,
    bank,
    date,
    endDate,
    page,
    search,
  ]);

  return { loading, requests, meta, revalidate };
}

export function useUserPayoutTransactionRequests(customParams: IParams = {}) {
  const {
    data,
    meta,
    loading,
    queryFn: revalidate,
  } = useAxios<PayoutTransactionRequest[], Meta>({
    request: (config) => fetchPayoutTransactionRequests(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });

  return { loading, requests: data || [], meta, revalidate };
}

export function useSingleRequest(id: string) {
  const [request, setRequest] = useState<RequestData | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchRequest() {
    setLoading(true);
    try {
      const { data } = await fetchAdminRequest(id);

      setRequest(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchRequest();
  }

  useEffect(() => {
    fetchRequest();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { loading, request, revalidate };
}

export function useUserRequests(customParams: IParams = {}) {
  const { data, meta, loading, queryFn } = useAxios<RequestData[], RequestMeta>(
    {
      request: (config) => fetchAccountRequests(config),
      params: sanitizedQueryParams(customParams),
      dependencies: [sanitizeURL(customParams)],
    }
  );

  return { loading, requests: data || [], meta, revalidate: queryFn };
}

export function useSingleUserRequest(id: string) {
  const [request, setRequest] = useState<RequestData | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchRequest() {
    setLoading(true);
    try {
      const { data } = await fetchRequestById(id);

      setRequest(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  function revalidate() {
    fetchRequest();
  }

  useEffect(() => {
    fetchRequest();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { loading, request, revalidate };
}
