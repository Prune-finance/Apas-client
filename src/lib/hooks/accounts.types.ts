/* eslint-disable react-hooks/exhaustive-deps */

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
