import type { AxiosRequestConfig } from "axios";
import { accountsApi, sendMoneyApi } from "./clients";
import {
  BeneficiaryPage,
  BeneficiaryQuery,
  BeneficiaryRequest,
  EurResult,
  GbpResult,
  SavedBeneficiary,
} from "@/lib/data/beneficiaries/types";

/**
 * GET v2 /beneficiaries/export?currency=&search=&type=&date=&endDate=
 * Every filter is optional. Returns the matching beneficiaries as JSON (the
 * list's shape); the page turns them into the CSV.
 * `date`: added on or after (YYYY-MM-DD). `endDate`: added before it (exclusive).
 */
export async function exportBeneficiaries(filters: {
  currency?: string | null;
  search?: string;
  type?: "INDIVIDUAL" | "COMPANY" | null;
  date?: string | null;
  endDate?: string | null;
}): Promise<SavedBeneficiary[]> {
  const params: Record<string, string> = {};
  if (filters.currency) params.currency = filters.currency;
  if (filters.search?.trim()) params.search = filters.search.trim();
  if (filters.type) params.type = filters.type;
  if (filters.date) params.date = filters.date;
  if (filters.endDate) params.endDate = filters.endDate;
  const { data } = await sendMoneyApi.get<{ data?: SavedBeneficiary[] }>("/beneficiaries/export", { params });
  return Array.isArray(data?.data) ? data.data : [];
}

/**
 * GET v2 /beneficiaries/requirements: the fields each currency's beneficiary needs.
 * Not wired in yet: the forms still use CURRENCY_SPECS (lib/data/beneficiaries).
 */
export const fetchBeneficiaryRequirements = (config?: AxiosRequestConfig) =>
  sendMoneyApi.get("/beneficiaries/requirements", config);

/** GET v2 /send-money/currencies: beneficiaries use its `receive` list. */
export const fetchBeneficiaryCurrencies = () =>
  sendMoneyApi.get<{ data?: { receive?: unknown[] } }>(
    "/send-money/currencies",
  );

/** Saves the beneficiary (POST v2 /beneficiaries) and returns its id. */
export async function saveBeneficiary(
  body: BeneficiaryRequest,
): Promise<string> {
  const { data } = await sendMoneyApi.post<{ data?: Record<string, unknown> }>(
    "/beneficiaries",
    body,
  );
  const saved = (data?.data ?? data) as Record<string, unknown>;
  const nested = saved?.beneficiary as Record<string, unknown> | undefined;
  const id = saved?.id ?? nested?.id ?? saved?.beneficiaryId;
  if (typeof id !== "string" || !id)
    throw new Error("The beneficiary was saved without an id");
  return id;
}

// NGN bank list. The path isn't confirmed yet: change it here.
export const NGN_BANKS_ENDPOINT = "/send-money/banks";

/** GET v2 /beneficiaries?currency=GBP&search=&type=&isFavourite=&page=&limit=&sort= */
export async function fetchSavedBeneficiaries({
  currency,
  search,
  type,
  isFavourite,
  page = 1,
  limit = 20,
  sort,
}: BeneficiaryQuery): Promise<BeneficiaryPage> {
  const { data } = await sendMoneyApi.get<{
    data?: SavedBeneficiary[];
    meta?: { total?: number; page?: number; limit?: number };
  }>("/beneficiaries", {
    params: {
      page,
      limit,
      ...(currency ? { currency } : {}),
      ...(search?.trim() ? { search: search.trim() } : {}),
      ...(type ? { type } : {}),
      ...(isFavourite ? { isFavourite: true } : {}),
      ...(sort ? { sort } : {}),
    },
  });
  const items = Array.isArray(data?.data) ? data.data : [];
  return {
    items,
    total: data?.meta?.total ?? items.length,
    page: data?.meta?.page ?? page,
    limit: data?.meta?.limit ?? limit,
  };
}

/** GET v2 /beneficiaries/:id: the full record, to fill the form with. */
export async function fetchSavedBeneficiary(
  id: string,
): Promise<SavedBeneficiary> {
  const { data } = await sendMoneyApi.get<{ data?: SavedBeneficiary }>(
    `/beneficiaries/${encodeURIComponent(id)}`,
  );
  const saved = (data?.data ?? data) as SavedBeneficiary;
  if (!saved?.id) throw new Error("The beneficiary wasn't found");
  return saved;
}

/** DELETE v2 /beneficiaries/:id */
export async function deleteSavedBeneficiary(id: string): Promise<void> {
  await sendMoneyApi.delete(
    `/beneficiaries/${encodeURIComponent(id)}`,
  );
}

/** GET the NGN banks for the bank picker. */
export const fetchNgnBanks = () =>
  sendMoneyApi.get<{ data: unknown }>(NGN_BANKS_ENDPOINT, {
    params: { currency: "NGN" },
  });

/**
 * POST /accounts/validate/dashboard (v1): checks bank details and returns the
 * bank. EUR: { currency, iban, bic }, GBP: { currency, accountNumber, sortCode }.
 */
export const validateBeneficiaryBank = (body: Record<string, string>) =>
  accountsApi.post<{ data: EurResult | GbpResult }>(
    "/accounts/validate/dashboard",
    body,
  );
