// The Company send money form's empty values.
export const sendMoneyRequest = {
  amount: "",
  companyName: "",
  destinationIBAN: "",
  destinationBIC: "",
  destinationAccountNumber: "",
  destinationSortCode: "",
  routingNumber: "",
  destinationBank: "",
  bankAddress: "",
  destinationCountry: "",
  invoice: "",
  reference: crypto.randomUUID(),
  narration: "",
  currency: "",
  phoneNumber: "",
  accountNumber: "",
  beneficiaryBankCode: "",
  gshTransferType: "",
  usdTransferType: "",
  saveBeneficiary: true,
};

export type CompanyRequest = typeof sendMoneyRequest;
