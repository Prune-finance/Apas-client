// The Individual send money form's empty values.
export const sendMoneyIndividualRequest = {
  firstName: "",
  lastName: "",
  destinationIBAN: "",
  destinationBIC: "",
  destinationBank: "",
  destinationAccountNumber: "",
  destinationSortCode: "",
  routingNumber: "",
  bankAddress: "",
  destinationCountry: "",
  amount: "",
  invoice: "",
  narration: "",
  currency: "",
  phoneNumber: "",
  accountNumber: "",
  beneficiaryBankCode: "",
  gshTransferType: "",
  usdTransferType: "",
  saveBeneficiary: true,
};

export type IndividualRequest = typeof sendMoneyIndividualRequest;
