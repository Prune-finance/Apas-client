/* eslint-disable react-hooks/exhaustive-deps */

export interface IUserRequest {
  id: string;
  type: "FREEZE" | "UNFREEZE" | "ACTIVATE" | "DEACTIVATE" | "ACCOUNT_ISSUANCE";
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  reason: string;
  supportingDocumentName: null | string;
  supportingDocumentUrl: null;
  adminSupportingDocumentName: null;
  adminSupportingDocumentUrl: null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  companyId: string;
  accountId: string;
  Company: Company;
  Account: Account;
}

export interface Company {
  name: string;
  id: string;
}

export interface Meta {
  total: number;
}


interface BaseData {
  id: string;
  status: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  reason: string | null;
  Company: {
    name: string;
    id: string;
    country: string;
    address: string;
    legalEntity: string;
    domain: string;
  };
  Currency?: {
    symbol?: string;
  };
  documentApprovals: Record<string, any>;
  country: string;
  Account?: Account;
}

export interface DebitRequest {
  id: string;
  accountId: string;
  reason: string;
  destinationFirstName: null;
  destinationLastName: null;
  destinationIBAN: string;
  destinationBIC: string;
  destinationCountry: string;
  destinationBank: string;
  reference: string;
  createdAt: Date;
  deletedAt: null;
  updatedAt: Date;
  amount: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  companyAccountId: null;
  Account: Account;
  staging: "TEST" | "LIVE";
}

export interface CurrencyRequest {
  Company: {
    name: string;
    companyStatus: "ACTIVE" | "INACTIVE" | string;
  };
  Currency: {
    symbol: string;
    name: string;
  };
  accountIdentifier: string;
  supportingDocumentUrl: string;
  accountName: string;
  accountType: "COMPANY_ACCOUNT" | string;
  companyId: string;
  currencyId: string;
  id: string;
  reason: string | null;
  stage: "TEST" | "LIVE" | string;
  status: "APPROVED" | "PENDING" | "REJECTED" | string;
  createdAt: Date;
}

export interface Account {
  id: string;
  firstName: string;
  lastName: string;
  accountId: number;
  accountName: string;
  accountNumber: string;
  accountDocuments: AccountDocuments;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  accountBalance: number;
  companyId: string;
  type: "USER" | "CORPORATE";
  status: string;
  accountRequestId: null;
  Company: Company;
}

export interface Company {
  name: string;
}

export interface AccountDocuments {
  idType: string;
  poaType: string;
  idFileURL: string;
  poaFileURL: string;
}

export interface Meta {
  total: number;
}

export interface UserRequestData extends BaseData {
  accountType: "USER";
  documentData: Director;
}

export interface CorporateRequestData extends BaseData {
  accountType: "CORPORATE";
  documentData: DocumentData;
}

export type RequestData = UserRequestData | CorporateRequestData;

export interface DocumentData {
  mermat: string;
  certOfInc: string;
  directors: Directors;
  shareholders: Shareholder;
}

export interface Directors {
  [key: `director_${number}`]: CorporateDirector;
}

export interface Shareholder {
  [key: `shareholder_${number}`]: CorporateDirector;
}

export interface Director {
  idFileURL: string;
  idType: string;
  poaFileURL: string;
  poaType: string;
}
export interface CorporateDirector {
  idFile: string;
  idFileBack?: string;
  idType: string;
  poaFile: string;
  poaType: string;
}

export interface RequestMeta {
  approvedRequests: number;
  pendingRequests: number;
  inactiveAccounts: number;
  total: number;
  companyName: string;
}

export interface Meta {
  total: number;
  page: number;
  limit: number;
}

export interface PayoutAccount {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  companyName: string;
  documentData: PayoutDocumentData;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  companyId: string;
  Company: Company;
}

export interface PayoutDocumentData {
  directors: PayoutDirector[];
  shareholders: PayoutDirector[];
}

export interface PayoutDirector {
  name: string;
  email: string;
  identityType: string;
  proofOfAddress: string;
  identityFileUrl: string;
  proofOfAddressFileUrl: string;
}

export interface Meta {
  total: number;
}

export interface LiveKeyRequest {
  id: string;
  status: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  companyId: string;
  Company: Company;
}

export interface Company {
  id: string;
  contactEmail: string;
  contactNumber: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: null;
  domain: string;
  name: string;
  staging: string;
  kycTrusted: boolean;
  address: string;
  country: string;
  legalEntity: string;
  cacCertificate: string;
  mermat: string;
  directors: LiveKeyDirector[];
  shareholders: LiveKeyDirector[];
  companyStatus: string;
  apiCalls: number;
  amlCompliance: null | string;
  businessBio: string;
  directorParticular: string;
  operationalLicense: null | string;
  shareholderParticular: null | string;
  pricingPlanId: string;
  contactFirstName: null | string;
  contactIdType: null | string;
  contactIdUrl: null | string;
  contactIdUrlBack: null | string;
  contactLastName: null | string;
  contactPOAType: null | string;
  contactPOAUrl: null | string;
  documents: Document[];
  lastLogIn: Date;
}

export interface LiveKeyDirector {
  name: string;
  email: string;
  identityType: string;
  proofOfAddress: string;
  identityFileUrl: string;
  identityFileUrlBack: string;
  proofOfAddressFileUrl: string;
}

export interface Document {
  title?: string;
  documentURL?: string;
}

export interface PayoutTransactionRequest {
  id: string;
  beneficiaryFullName: string;
  destinationIBAN: string;
  destinationBIC: string;
  destinationCountry: string;
  destinationBank: string;
  reference: string;
  amount: number;
  reason: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  PayoutAccount: {
    accountName: string;
    accountNumber: string;
  };
}
