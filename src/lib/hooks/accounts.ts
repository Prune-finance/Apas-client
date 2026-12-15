/* eslint-disable react-hooks/exhaustive-deps */

import { useState, useEffect, useMemo } from "react";
import { IParams } from "@/lib/schema";

import useAxios from "./useAxios";
import { sanitizedQueryParams, sanitizeURL, downloadFileFromUrl } from "../utils";
import { exportAdminAllAccounts, exportAdminDefaultAccounts, exportAdminIssuedAccounts, exportAdminPayoutAccounts, fetchAccountByNumber, fetchAccountDashboard, fetchAccountIssuanceRequests, fetchAccountStatistics, fetchAdminAccount, fetchAdminAccountByNumber, fetchAdminAccounts, fetchAdminCompanyDefaultAccount, fetchAdminCompanyPayoutAccount, fetchAdminCurrencyAccount, fetchAdminPayoutAccounts, fetchBanks, fetchBeneficiaryAccounts, fetchCompanyCurrencyAccounts, fetchCurrencyAccount, fetchCurrencyAccountByCurrency, fetchCurrencyAccountList, fetchCurrencyAccountRequestStatus, fetchCurrencyAccountStatus, fetchDefaultAccountDetails, fetchPayoutAccount, fetchPayoutCurrencyAccounts, fetchUserAccounts, fetchValidateDashboard, searchBeneficiaryAccounts, validateBankDetails } from "@/lib/api/accounts";


export function useAccounts(customParams: IParams = {}) {
  const [accounts, setAccounts] = useState<AccountData[]>([]);
  const [meta, setMeta] = useState<AccountMeta>();
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.type && { type: customParams.type }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.accountName && {
        accountName: customParams.accountName,
      }),
      ...(customParams.accountNumber && {
        accountNumber: customParams.accountNumber,
      }),
    };
  }, [customParams]);

  const {
    limit,
    date,
    endDate,
    status,
    type,
    page,
    accountName,
    accountNumber,
  } = obj;

  async function fetchAccounts() {
    setLoading(true);
    const params = new URLSearchParams(
      obj as Record<string, string>
    ).toString();
    try {
      const { data } = await fetchAdminAccounts(params);

      setMeta(data.meta);
      setAccounts(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => fetchAccounts();

  useEffect(() => {
    fetchAccounts();

    return () => {
      // Any cleanup code can go here
    };
  }, [date, limit, status, type, page, accountName, accountNumber, endDate]);

  return { loading, accounts, revalidate, meta };
}

export function useSingleAccount(id: string) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAccount() {
    setLoading(true);
    try {
      const { data } = await fetchAdminAccount(id);

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

export function useBusinessDefaultAccount(id: string, currencyCode?: string) {
  const [account, setAccount] = useState<DefaultAccount | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAccount() {
    setLoading(true);
    try {
      const query = currencyCode ? `?currencyCode=${currencyCode}` : "";
      const { data } = await fetchAdminCompanyDefaultAccount(id, query);

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

export function useBusinessPayoutAccount(id: string, currencyCode?: string) {
  const [account, setAccount] = useState<DefaultAccount | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAccount() {
    setLoading(true);
    try {
      const query = currencyCode ? `?currencyCode=${currencyCode}` : "";
      const { data } = await fetchAdminCompanyPayoutAccount(id, query);

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

export function usePayoutAccount(customParams: IParams = {}) {
  const [accounts, setAccounts] = useState<AccountData[] | null>(null);
  const [meta, setMeta] = useState<{ total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.business && { business: customParams.business }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const { limit, date, endDate, status, business, page, search } = obj;

  async function fetchAccount() {
    setLoading(true);
    try {
      const params = new URLSearchParams(
        obj as Record<string, string>
      ).toString();

      const { data } = await fetchAdminPayoutAccounts(params);

      setAccounts(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, [limit, date, endDate, status, business, page, search]);

  return { loading, accounts, revalidate, meta };
}

export function useAccountStatistics({
  frequency,
  accountType,
  currencyCode,
}: {
  frequency: string;
  accountType: "COMPANY_ACCOUNT" | "ISSUED_ACCOUNT" | "PAYOUT_ACCOUNT";
  currencyCode?: string;
}) {
  const { loading, data, meta, queryFn } = useAxios<StatInterval[], AccountStatsMeta>({
    request: (config) => fetchAccountStatistics(config),
    params: { frequency, accountType, ...(currencyCode && { currency: currencyCode }) },
    dependencies: [frequency, accountType, currencyCode],
  });

  return { loading, data: data || [], meta, revalidate: queryFn };
}

export function useUserAccounts(customParams: IParams = {}) {
  const { data, meta, loading, queryFn } = useAxios<AccountData[], AccountMeta>(
    {
      request: (config) => fetchUserAccounts(config),
      params: sanitizedQueryParams(customParams),
      dependencies: [sanitizeURL(customParams)],
    }
  );

  const {
    data: issuanceRequests,
    loading: statusLoading,
    queryFn: revalidateIssuance,
  } = useAxios<{ id: string; status: "PENDING" | "APPROVED" | "REJECTED" }[]>({
    request: (config) => fetchAccountIssuanceRequests(config),
    params: { type: "ACCOUNT_ISSUANCE" },
  });

  return {
    loading,
    accounts: data || [],
    revalidate: queryFn,
    revalidateIssuance,
    meta,
    statusLoading,
    issuanceRequests,
  };
}

export function useValidateAccount({
  iban,
  bic,
}: {
  iban: string;
  bic: string;
}) {
  const [validateDetails, setValidatedDetails] = useState<ValidatedIban | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  async function validateAccount() {
    setLoading(true);
    try {
      const { data } = await fetchValidateDashboard();
      setValidatedDetails(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    validateAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, [iban, bic]);

  return {
    loading,
    validateDetails,
  };
}

export async function validateAccount({
  iban,
  bic,
}: {
  iban: string;
  bic: string;
}): Promise<ValidatedIban | null> {
  try {
    const { data } = await validateBankDetails({
      iban,
      bic,
    });
    return data.data;
  } catch (error) {
    return null;
  }
}
export async function validateAccountGBP({
  accountNumber,
  sortCode,
}: {
  accountNumber: string;
  sortCode: string;
}): Promise<ValidatedIban | null> {
  try {
    const { data } = await validateBankDetails({
      accountNumber,
      sortCode,
      currency: "GBP",
    });
    return data.data;
  } catch (error) {
    return null;
  }
}

export interface ValidatedIban {
  swiftCodes: string;
  bankName: string;
  bankTown: string;
  bankAddress: string;
  bankBranch: string;
  address: string;
  city: string;
  state: string;
  country: string;
  countryCode: string;
  zipCode: string;
  supportPaymentMethod: string;
}

interface MetaAccount {
  hasPendingActivate: boolean;
  hasPendingDeactivate: boolean;
  hasPendingFreeze: boolean;
}

export function useSingleUserAccount(id: string, currency: string = "EUR") {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState<MetaAccount | null>(null);

  async function fetchAccount() {
    setLoading(true);
    try {
      const { data } = await fetchAccountDashboard(id, currency);

      setAccount(data.data);
      setMeta(data.meta);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, meta, revalidate };
}

export function useSingleAccountByIBAN(iban: string, currencyCode?: string) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAccount() {
    if (!iban) return;
    setLoading(true);

    try {
      const { data } = await fetchAdminAccountByNumber(iban, {
        params: currencyCode ? { currencyCode } : undefined,
      });

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {};
  }, [iban, currencyCode]);

  return { loading, account, revalidate };
}

export function useSingleUserAccountByIBAN(iban: string, currencyCode?: string) {
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchAccount() {
    if (!iban) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      console.log("Fetching single user account by IBAN:", iban);
      const { data } = await fetchAccountByNumber(iban, {
        params: currencyCode ? { currencyCode } : undefined,
      });

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  async function revalidate() {
    fetchAccount();
  }

  useEffect(() => {
    fetchAccount();

    return () => {};
  }, [iban, currencyCode]);

  return { loading, account, revalidate };
}

export function useUserDefaultAccount() {
  const [account, setAccount] = useState<DefaultAccount | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchDefaultAccountDetails();

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

export function useUserCurrencyAccountByID(id: string, currency: string) {
  const [currencyAccount, setCurrencyAccount] = useState<DefaultAccount | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchCurrencyAccount(id, currency);
      console.log(data);
      setCurrencyAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, currencyAccount, revalidate };
}

export function useAdminGetCompanyCurrencyAccountByID(
  id: string,
  currency?: string
) {
  const [currencyAccount, setCurrencyAccount] = useState<DefaultAccount | null>(
    null
  );
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchAdminCurrencyAccount(id, currency ? `?currency=${currency}` : "");
      setCurrencyAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, currencyAccount, revalidate };
}

export function useUserCurrencyAccount() {
  const [currencyAccount, setCurrencyAccount] = useState<
    CurrencyAccount[] | null
  >(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchCompanyCurrencyAccounts();

      setCurrencyAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, currencyAccount, revalidate };
}

export function useAvailableCurrencies() {
  const { currencyAccount, loading } = useUserCurrencyAccount();

  const currencies = useMemo(() => {
    const extra = (currencyAccount ?? [])
      .map((a) => a.currency ?? a.AccountRequests?.Currency?.symbol)
      .filter((c): c is string => Boolean(c));
    return ["EUR", ...Array.from(new Set(extra))];
  }, [currencyAccount]);

  return { currencies, loading };
}

export function useBeneficiaryAccount(
  customParams: IParams = {},
  currency: string
) {
  const [beneficiaryAccount, setBeneficiaryAccount] = useState<
    BeneficiaryAccountProps[] | null
  >(null);
  const [meta, setMeta] = useState<{ total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const obj = useMemo(() => {
    return {
      ...(customParams.limit && { limit: customParams.limit }),
      ...(customParams.date && { date: customParams.date }),
      ...(customParams.endDate && { endDate: customParams.endDate }),
      ...(customParams.status && { status: customParams.status }),
      ...(customParams.page && { page: customParams.page }),
      ...(customParams.search && { search: customParams.search }),
    };
  }, [customParams]);

  const { limit, date, endDate, status, page, search } = obj;

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const params = new URLSearchParams(
        obj as Record<string, string>
      ).toString();

      const { data } = await fetchBeneficiaryAccounts(params, currency);

      setBeneficiaryAccount(data?.data);
      setMeta(data?.meta ?? null);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {};
  }, [limit, date, endDate, status, page, search, currency]);

  return { loading, beneficiaryAccount, revalidate, meta };
}

export function useSendMoneyBeneficiary(
  search: string,
  currency: string,
  type: string
) {
  const [beneficiaryAccount, setBeneficiaryAccount] = useState<
    BeneficiaryAccountProps[] | null
  >(null);

  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await searchBeneficiaryAccounts(search, currency, type);

      setBeneficiaryAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {};
  }, [search, currency, type]);

  return { loading, beneficiaryAccount, revalidate };
}

export function useUserListCurrencyAccount() {
  const [listCurrency, setListCurrency] = useState<
    ListCurrencyAccount[] | null
  >(null);
  const [loading, setLoading] = useState(true);

  async function fetchListAccount() {
    setLoading(true);
    try {
      const { data } = await fetchCurrencyAccountRequestStatus();

      setListCurrency(data?.data);
      console.log(data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchListAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, listCurrency };
}

export function useAdminGetCompanyCurrencyAccountsList(
  id: string,
  params?: IParams
) {
  const [currencyAccount, setCurrencyAccount] = useState<
    CurrencyAccount[] | null
  >(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const query = new URLSearchParams(
        params as Record<string, string>
      ).toString();

      const { data } = await fetchCurrencyAccountList(id, query);

      setCurrencyAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, currencyAccount, revalidate };
}

export function useUserCurrencyGBPAccount(currency: string) {
  const [account, setAccount] = useState<DefaultAccount | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchCurrencyAccountByCurrency(currency);

      setAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

export function useCheckCurrencyList() {
  const [account, setAccount] = useState([]);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchCurrencyAccountStatus();

      setAccount(data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}
export function useUserListOfBanks() {
  const [banks, setBanks] = useState<ListOfBanks[] | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchBanks();

      setBanks(data?.data?.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, banks };
}

export function useUserDefaultPayoutAccount() {
  const [account, setAccount] = useState<DefaultAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // {{account-srv}}/v1/accounts/payout

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchPayoutAccount();

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}
export function useUserDefaultPayoutAccountGBP() {
  const [account, setAccount] = useState<DefaultAccount[] | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchDefaultAccount() {
    setLoading(true);
    try {
      const { data } = await fetchPayoutCurrencyAccounts();

      setAccount(data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const revalidate = async () => fetchDefaultAccount();

  useEffect(() => {
    fetchDefaultAccount();

    return () => {
      // Any cleanup code can go here
    };
  }, []);

  return { loading, account, revalidate };
}

interface AccountExportResult {
  url: string;
  key: string;
  filename: string;
  expiresInSeconds: number;
}

async function openAccountExportUrl(promise: Promise<{ data: { data: AccountExportResult } }>) {
  const { data } = await promise;
  await downloadFileFromUrl(data.data.url, data.data.filename || "export");
}

export function exportBusinessAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminDefaultAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportAllAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminAllAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportIssuedAdminAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminIssuedAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportPayoutAdminAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminPayoutAccounts({ params: sanitizedQueryParams(params) }));
}

export interface AccountMeta {
  active: number;
  inactive: number;
  total: number;
  frozen: number;
  deactivated: number;
}

export interface AccountData {
  id: string;
  firstName: string;
  lastName: string;
  accountId: number;
  accountName: string;
  accountIban?: string;
  accountNumber: string;
  walletId?: string;
  accountDocuments: AccountDocuments;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  accountBalance: number;
  accountIdentifier: string;
  Company: {
    name: string;
    id: string;
    issuedAccountCount?: number;
  };
  staging: "TEST" | "LIVE";
  type: "USER" | "CORPORATE";
  status: "ACTIVE" | "INACTIVE" | "FROZEN";
  isTrusted?: boolean;
}

export interface AccountDocuments {
  idType: string;
  poaType: string;
  idFileURL: string;
  poaFileURL: string;
}

type DocumentType = "passport" | "driverLicense" | "nationalID" | string;
type POAType = "bankStatement" | "utilityBill" | "leaseAgreement" | string;

export interface PersonDocuments {
  idFile: string;
  idType: DocumentType;
  poaFile: string;
  poaType: POAType;
}

export interface CorporateAccountDocuments {
  directors: {
    [key: string]: PersonDocuments;
  };
  shareholders: {
    [key: string]: PersonDocuments;
  };
}

export interface BaseAccount {
  id: string;
  firstName: string;
  lastName: string;
  accountId: number;
  accountName: string;
  accountNumber: string;
  accountType?: string;
  walletId: string;
  accountBic?: string;
  accountIban?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  accountBalance: number;
  currencyType?: "EUR" | "GBP" | "NGN" | "GHS" | string;
  currency?: "GHS" | "GBP" | "NGN" | "EUR" | "USD" | string;
  companyId: string;
  companyName?: string;
  status: "ACTIVE" | "INACTIVE" | "FROZEN";
  isTrusted?: boolean;
  sortCode: string;
  AccountRequests?: {
    Currency: Record<string, any>;
  };
}

export interface UserAccount extends BaseAccount {
  accountDocuments: AccountDocuments;
  type: "USER";
}

export interface CorporateAccount extends BaseAccount {
  accountDocuments: CorporateAccountDocuments;
  type: "CORPORATE";
}

export interface DefaultAccountDocuments {
  directors: Director[];
  shareholders: Director[];
}

export interface DefaultCorporateAccount extends BaseAccount {
  accountDocuments: DefaultAccountDocuments;
  type: "CORPORATE";
}

export interface Director {
  name: string;
  email: string;
  identityType: string;
  proofOfAddress: string;
  identityFileUrl: string;
  identityFileUrlBack: string;
  proofOfAddressFileUrl: string;
}

export type Account = UserAccount | CorporateAccount;

export type DefaultAccount = UserAccount | DefaultCorporateAccount;

export interface CurrencyAccount {
  id: string;
  firstName: string;
  lastName: string;
  isTrusted: boolean;
  accountRequestId: string;
  accountIdentifier: string;
  walletId: string;
  accountName: string;
  accountNumber: string;
  accountIban: string;
  accountBic: string;
  accountType: "COMPANY_ACCOUNT" | string;
  currencyType?: "EUR" | "GBP" | "NGN" | "GHS" | string;
  accountBalance: number;
  accountDocuments: Record<string, any>;
  companyId: string;
  currency?: "GHS" | "GBP" | "NGN" | "EUR" | "USD" | string;
  staging: "TEST" | "PRODUCTION" | string;
  status: "ACTIVE" | "PENDING" | "REJECTED" | string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  AccountRequests: {
    Currency: Record<string, any>;
  };
}

export interface BeneficiaryAccountProps {
  id: string;
  createdAt: string;
  updatedAt: string;
  companyId: string;
  currencyId: string;
  companyName: string;
  alias: string;
  type: "DASHBOARD";
  status: "PENDING_VERIFICATION";
  isFavorite: boolean;
  identifierValue: string;
  firstName: string;
  lastName: string;
  bankName: string;
  accountNumber: string | null;
  accountIban: string;
  sortCode: string | null;
  routingNumber: string | null;
  swiftBic: string;
  accountHolderAddress: string;
  walletId: string | null;
  mobileOperator: string | null;
  countryCode: string | null;
  Company: { id: string; name: string };
  Currency: { id: string; symbol: string; name: string };
  /** the currency code, e.g. "EUR" (newer responses send this instead of Currency) */
  currency?: string | null;
}

export interface ListOfBanks {
  bankCode: string;
  bankName: string;
  payoutType: "MobileMoney" | "BankTransfer" | string;
}

export interface ListCurrencyAccount {
  Currency: "GHS" | "GBP" | "NGN" | "EUR" | string;
  accountType: "PAYOUT_ACCOUNT" | "COMPANY_ACCOUNT" | string;
  companyId: "d1dfc7e9-12b7-4dff-9822-028384b302a5";
  stage: "TEST" | "PRODUCTION" | string;
  status: "APPROVED" | "PENDING" | "REJECTED" | "ISSUED" | string;
}

export interface StatInterval {
  interval: string;
  total: number;
}

export interface AccountStatsMeta {
  currencyCode?: string;
  activeAccounts?: number;
  inactiveAccounts?: number;
  totalInflow?: number;
  totalOutflow?: number;
  totalAccounts?: number;
  totalAmount?: number;
}
