import createAxiosInstance from "@/lib/axios";
import {
  AccountKey,
  BeneficiaryFormValues,
  NgnBank,
  emptyAccount,
  specFor,
} from "./beneficiaryForm";

// GET /accounts/beneficiaries lives on the accounts (v1) service
const api = createAxiosInstance("accounts");

/** One row of GET /accounts/beneficiaries (and GET /accounts/beneficiaries/:id). */
export type SavedBeneficiary = {
  id: string;
  alias: string | null;
  type: "INDIVIDUAL" | "COMPANY";
  status: string | null;
  createdAt?: string;
  updatedAt?: string;
  isFavorite: boolean;
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  accountHolderAddress: string | null;
  accountIban: string | null;
  accountNumber: string | null;
  bankName: string | null;
  countryCode: string | null;
  mobileOperator: string | null;
  routingNumber: string | null;
  sortCode: string | null;
  swiftBic: string | null;
  walletId: string | null;
  Currency?: { symbol: string; name: string } | null;
  /** anything else the API sends (bankCode, bsb, a structured address…) */
  [extra: string]: unknown;
};

export type BeneficiaryPage = {
  items: SavedBeneficiary[];
  total: number;
  page: number;
  limit: number;
};

export type BeneficiaryQuery = {
  /** only this currency's beneficiaries; all of them when left out */
  currency?: string | null;
  /** alias, names, account number… */
  search?: string;
  type?: "INDIVIDUAL" | "COMPANY" | null;
  /** favourites first */
  isFavourite?: boolean;
  page?: number;
  /** at most 100 */
  limit?: number;
  /** by date added */
  sort?: "asc" | "desc";
};

/** GET /accounts/beneficiaries?currency=GBP&search=&type=&isFavourite=&page=&limit=&sort= */
export async function fetchSavedBeneficiaries({
  currency,
  search,
  type,
  isFavourite,
  page = 1,
  limit = 20,
  sort,
}: BeneficiaryQuery): Promise<BeneficiaryPage> {
  const { data } = await api.get<{
    data?: SavedBeneficiary[];
    meta?: { total?: number; page?: number; limit?: number };
  }>("/accounts/beneficiaries", {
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

/** GET /accounts/beneficiaries/:id: the full record, to fill the form with. */
export async function fetchSavedBeneficiary(id: string): Promise<SavedBeneficiary> {
  const { data } = await api.get<{ data?: SavedBeneficiary }>(
    `/accounts/beneficiaries/${encodeURIComponent(id)}`
  );
  const saved = (data?.data ?? data) as SavedBeneficiary;
  if (!saved?.id) throw new Error("The beneficiary wasn't found");
  return saved;
}

/** "Odafe David" or the company name, falling back to the alias. */
export const savedName = (b: SavedBeneficiary) =>
  (b.type === "COMPANY"
    ? b.companyName
    : [b.firstName, b.lastName].filter(Boolean).join(" ")) ||
  b.companyName ||
  b.alias ||
  "Beneficiary";

/** DELETE /accounts/beneficiaries/:id/delete */
export async function deleteSavedBeneficiary(id: string): Promise<void> {
  await api.delete(`/accounts/beneficiaries/${encodeURIComponent(id)}/delete`);
}

/** "OD" for Odafe David, "AS" for Acme Supplies */
export const savedInitials = (b: SavedBeneficiary) =>
  savedName(b)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** "1272883728119 - Standard Bank" (the IBAN or wallet when there's no account number) */
export const savedAccountLine = (b: SavedBeneficiary) => {
  const account = b.accountNumber || b.accountIban || b.walletId || "";
  const bank = b.bankName || b.mobileOperator || "";
  return [account, bank].filter(Boolean).join(" - ");
};

const text = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/**
 * The form values for a saved beneficiary, for the given "to" currency: the
 * payment method is the first one whose fields the record fills.
 */
export function savedToForm(
  b: SavedBeneficiary,
  currency: string,
  ngnBanks: NgnBank[] = []
): { values: BeneficiaryFormValues; hasAddress: boolean } {
  const account = emptyAccount();
  const source: Record<AccountKey, unknown> = {
    accountNumber: b.accountNumber,
    sortCode: b.sortCode,
    iban: b.accountIban ?? b.iban,
    routingNumber: b.routingNumber,
    swiftBic: b.swiftBic,
    institutionNumber: b.institutionNumber,
    transitNumber: b.transitNumber,
    bsb: b.bsb,
    bankCode: b.bankCode,
    bankName: b.bankName,
    walletId: b.walletId,
    mobileOperator: b.mobileOperator,
  };
  (Object.keys(source) as AccountKey[]).forEach((k) => (account[k] = text(source[k])));

  // NGN: the bank list is keyed by code; find it by name when the record has none
  if (currency === "NGN" && !account.bankCode && account.bankName) {
    const name = account.bankName.toLowerCase();
    account.bankCode = ngnBanks.find((bank) => bank.name.toLowerCase() === name)?.code ?? "";
  }

  const methods = specFor(currency).methods;
  const method =
    methods.find((m) => m.fields.every((f) => account[f.key])) ??
    methods.find((m) => m.fields.some((f) => f.key !== "bankName" && account[f.key])) ??
    methods[0];

  // the address: structured when the API gives one, else the one-line holder address
  const structured = (b.address ?? null) as Record<string, unknown> | null;
  const address = structured
    ? {
        line1: text(structured.line1 ?? structured.addressLine1),
        line2: text(structured.line2 ?? structured.addressLine2),
        city: text(structured.city),
        state: text(structured.state ?? structured.region),
        postalCode: text(structured.postalCode ?? structured.postcode),
        country: text(structured.country) || text(b.countryCode),
      }
    : {
        line1: text(b.accountHolderAddress),
        line2: "",
        city: "",
        state: "",
        postalCode: "",
        country: b.accountHolderAddress ? text(b.countryCode) : "",
      };

  return {
    values: {
      type: b.type === "COMPANY" ? "COMPANY" : "INDIVIDUAL",
      firstName: text(b.firstName),
      lastName: text(b.lastName),
      companyName: text(b.companyName),
      alias: text(b.alias),
      method: method.id,
      account,
      address,
    },
    hasAddress: !!address.line1,
  };
}
