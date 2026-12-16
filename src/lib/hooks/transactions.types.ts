import { BusinessData } from "./businesses";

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
