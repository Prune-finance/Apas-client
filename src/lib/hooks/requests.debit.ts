/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";
import { BusinessData } from "./businesses";
import { sanitizedQueryParams, sanitizeURL } from "../utils";
import useAxios from "./useAxios";
import { fetchAdminDebitRequests, fetchAdminPayoutRequests, fetchBusinessDebitRequests, fetchBusinessRequestsByType, fetchBusinessesWithAccountRequests, fetchBusinessesWithDebitRequests, fetchDebitRequests, fetchKeyRequest, fetchKeyRequests } from "@/lib/api/requests";
import type { DebitRequest, IUserRequest, LiveKeyRequest, Meta, PayoutAccount, RequestMeta } from "./requests.types";

interface IDebitRequest extends Omit<IParams, "type" | "query"> {}
export function useDebitRequests(customParams: IDebitRequest = {}) {
  const [requests, setRequests] = useState<DebitRequest[]>([]);
  // const [meta, setMeta] = useState<RequestMeta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchAccounts() {
    const params = new URLSearchParams(obj as Record<string, string>);
    setLoading(true);
    try {
      const { data } = await fetchAdminDebitRequests({
        params,
      });

      setRequests(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obj.date, obj.endDate, obj.limit, obj.status, obj.search]);

  return { loading, requests, revalidate };
}

export function usePayoutRequests(customParams: IDebitRequest = {}) {
  const [requests, setRequests] = useState<PayoutAccount[]>([]);
  const [meta, setMeta] = useState<RequestMeta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.companyId && { companyId: customParams.companyId }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchAccounts() {
    const params = new URLSearchParams(obj as Record<string, string>);
    setLoading(true);
    try {
      const { data } = await fetchAdminPayoutRequests({
        params,
      });

      setRequests(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    obj.date,
    obj.limit,
    obj.status,
    obj.companyId,
    obj.endDate,
    obj.business,
    obj.search,
  ]);

  return { loading, requests, revalidate, meta };
}

export function useCompanyWithAccountRequests(customParams: IParams = {}) {
  const [businesses, setBusinesses] = useState<BusinessData[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchBusinessWithDebitReq() {
    const params = new URLSearchParams(obj as Record<string, string>);
    setLoading(true);
    try {
      const { data } = await fetchBusinessesWithAccountRequests({
          params,
        });

      setBusinesses(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchBusinessWithDebitReq();

  useEffect(() => {
    fetchBusinessWithDebitReq();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    obj.date,
    obj.endDate,
    obj.limit,
    obj.status,
    obj.page,
    obj.business,
    obj.search,
  ]);

  return { loading, businesses, revalidate, meta };
}

export function useCompanyWithDebitRequests(customParams: IParams = {}) {
  const [businesses, setBusinesses] = useState<BusinessData[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchBusinessWithDebitReq() {
    const params = new URLSearchParams(obj as Record<string, string>);
    setLoading(true);
    try {
      const { data } = await fetchBusinessesWithDebitRequests({
          params,
        });

      setBusinesses(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchBusinessWithDebitReq();

  useEffect(() => {
    fetchBusinessWithDebitReq();

    return () => {
      // Any cleanup code can go here
    };
  }, [
    obj.date,
    obj.endDate,
    obj.limit,
    obj.status,
    obj.page,
    obj.business,
    obj.search,
  ]);

  return { loading, businesses, revalidate, meta };
}

export function useCompanyDebitRequests(
  id: string,
  customParams: IDebitRequest = {}
) {
  const [requests, setRequests] = useState<DebitRequest[]>([]);
  const [meta, setMeta] = useState<RequestMeta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  async function fetchAccounts() {
    const params = new URLSearchParams(obj as Record<string, string>);
    setLoading(true);
    try {
      // const { data } = await axios.get(
      //   `${process.env.NEXT_PUBLIC_PAYOUT_URL}/admin/debit/${id}/requests?${params}`,
      //   { headers: { Authorization: `Bearer ${Cookies.get("auth")}` } }
      // );

      const { data } = await fetchBusinessDebitRequests(id, {
          params,
        });

      setRequests(data.data);
      setMeta(data.meta as RequestMeta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obj.date, obj.endDate, obj.limit, obj.status, obj.page, obj.search]);

  return { loading, requests, revalidate, meta };
}

export function useLiveKeyRequests(customParams: IParams = {}) {
  const [requests, setRequests] = useState<LiveKeyRequest[]>([]);
  const [meta, setMeta] = useState<Meta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const { limit, page, date, endDate, business, status, search } = obj;
  async function fetchAccounts() {
    setLoading(true);
    try {
      const params = new URLSearchParams(obj as Record<string, string>);

      const { data: res } = await fetchKeyRequests({
          params,
        });

      setRequests(res.data);
      setMeta(res.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [limit, page, date, endDate, business, status, search]);

  return { loading, requests, revalidate, meta };
}

export function useSingleLiveKeyRequests(id: string) {
  const [requests, setRequests] = useState<LiveKeyRequest>();

  const [loading, setLoading] = useState(true);

  async function fetchAccounts() {
    setLoading(true);
    try {
      const { data: res } = await fetchKeyRequest(id);

      setRequests(res.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, requests, revalidate };
}

interface ICompanyRequest extends Omit<IParams, "query"> {}
export function useCompanyRequests(
  customParams: ICompanyRequest = {},
  id: string = "",
  all: boolean = false
) {
  const [requests, setRequests] = useState<IUserRequest[]>([]);
  const [meta, setMeta] = useState<{ total: number }>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.type && { type: customParams.type }),
    };
  }, [customParams]);

  async function fetchAccounts() {
    const params = new URLSearchParams(obj as Record<string, string>);

    setLoading(true);

    try {
      const path = all ? "/all" : "";

      const { data } = await fetchBusinessRequestsByType(id, path, {
          params,
        });

      setRequests(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => await fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [obj.date, obj.limit, obj.status, obj.type, obj.page]);

  return { loading, requests, revalidate, meta };
}


export function useUserDebitRequests(customParams: IParams = {}) {
  const { data, meta, loading, queryFn } = useAxios<
    DebitRequest[],
    RequestMeta
  >({
    request: (config) => fetchDebitRequests(config),
    params: sanitizedQueryParams(customParams),
    dependencies: [sanitizeURL(customParams)],
  });
  // const [requests, setRequests] = useState<DebitRequest[]>([]);
  // const [meta, setMeta] = useState<RequestMeta>();
  // const [loading, setLoading] = useState(true);

  // const obj = useMemo(() => {
  //   return {
  //     ...(customParams.limit && { limit: customParams.limit }),
  //     ...(customParams.date && { date: customParams.date }),
  //     ...(customParams.endDate && { endDate: customParams.endDate }),
  //     ...(customParams.status && { status: customParams.status }),
  //     ...(customParams.accountName && {
  //       accountName: customParams.accountName,
  //     }),
  //     ...(customParams.page && { page: customParams.page }),
  //   };
  // }, [customParams]);

  // const { limit, date, endDate, status, page, accountName } = obj;

  // async function fetchRequests() {
  //   const params = new URLSearchParams(obj as Record<string, string>);

  //   setLoading(true);

  //   try {
  //     const { data } = await payoutAxiosInstance.get(`/payout/debit/requests`, {
  //       params,
  //     });

  //     setRequests(data.data);
  //     setMeta(data.meta);
  //   } catch (error) {
  //     console.log(error);
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  // const revalidate = async () => await fetchRequests();

  // useEffect(() => {
  //   fetchRequests();

  //   return () => {
  //     // Any cleanup code can go here
  //   };
  // }, [limit, date, endDate, status, page, accountName]);

  return { loading, requests: data || [], revalidate: queryFn, meta };
}
