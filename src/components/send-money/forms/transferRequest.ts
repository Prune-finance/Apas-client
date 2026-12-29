import type { PaymentDocument } from "@/components/send-money/DocumentDetails";
import { methodFor, specFor } from "@/lib/data/beneficiaries/accountFields";
import { bankCodeKey, beneficiaryDisplayName, cleanCode } from "@/lib/data/beneficiaries/beneficiaryForm";
import { toCountryCode } from "@/lib/data/send-money/country";
import type { SenderProfile, TransferRequest } from "@/lib/data/send-money/types";
import type { AddressValues, TransferValues } from "./transferForm";

/** What the POST /send-money/transfers body is built from (the page's state). */
export type TransferRequestInput = {
  values: TransferValues;
  sendCurrency: string | null;
  receiveCurrency: string | null;
  typedSide: "send" | "receive";
  /** the amount sent (typed, or worked out from what the recipient gets) */
  amount: number;
  receiveInput: number | string;
  /** USD: the extra sections are switched on */
  showExtras: boolean;
  ngnBankName: (code: string) => string;
  senderProfile: SenderProfile | null;
  businessName: string;
};

const addressOf = (a: AddressValues) =>
  a.line1.trim() || a.city.trim()
    ? {
        line1: a.line1.trim(),
        line2: a.line2.trim() || null,
        city: a.city.trim(),
        postalCode: a.postalCode.trim(),
        country: a.country,
      }
    : null;

const oneLine = (a: AddressValues) =>
  [a.line1, a.line2, a.city, a.postalCode].map((p) => p.trim()).filter(Boolean).join(", ") || null;

/** POST /send-money/transfers body, from the form. */
export function transferRequest(
  input: TransferRequestInput,
  savedBeneficiaryId: string | null,
  docs: PaymentDocument[],
): TransferRequest {
  const { values: v, receiveCurrency, showExtras, senderProfile } = input;
  const b = v.beneficiary;
  const spec = specFor(receiveCurrency);
  const fullDetails = !!spec.fullDetails;
  const method = methodFor(receiveCurrency, b.method);
  // only the details the chosen method collects
  const detail = (key: keyof typeof b.account) =>
    method.fields.some((f) => f.key === key) ? cleanCode(b.account[key]) || null : null;
  const bankName =
    b.account.bankName.trim() || (b.account.bankCode ? input.ngnBankName(b.account.bankCode) : "") || null;
  // USD: the "SWIFT/BIC or Routing Number" field: digits only → routingNumber, else swiftBic
  const bankCode = detail("swiftBic");
  const codeIsRouting =
    !!bankCode &&
    method.fields.some((f) => f.key === "swiftBic" && f.check.kind === "bicOrRouting") &&
    bankCodeKey(bankCode) === "routingNumber";
  const fixedSide = input.typedSide === "send" ? "SEND" : "RECEIVE";
  const fixedAmount = fixedSide === "SEND" ? input.amount : Number(input.receiveInput) || 0;

  return {
    sourceCurrency: input.sendCurrency ?? "",
    targetCurrency: receiveCurrency ?? "",
    amount: fixedAmount.toFixed(2),
    fixedSide,
    // saved first with POST /beneficiaries; the details are repeated here
    beneficiary: {
      savedBeneficiaryId,
      save: false,
      type: b.type,
      accountName: beneficiaryDisplayName(b),
      accountNumber: detail("accountNumber") ?? detail("walletId"),
      iban: detail("iban"),
      sortCode: detail("sortCode"),
      routingNumber: codeIsRouting ? bankCode : detail("routingNumber"),
      swiftBic: codeIsRouting ? null : bankCode,
      bankName,
      bankAddress: fullDetails ? v.bank.address.trim() || null : null,
      bankCountry: fullDetails ? v.bank.country || null : null,
      address: spec.addressRequired ? addressOf(b.address) : null,
    },
    narration: v.narration.trim(),
    intermediaryBank:
      showExtras && v.intermediary.bic.trim()
        ? {
            bankName: v.intermediary.bankName.trim(),
            bic: v.intermediary.bic.trim(),
            accountNumber: v.intermediary.accountNumber.trim(),
            country: v.intermediary.country,
          }
        : null,
    ultimateDebtor:
      showExtras && v.debtor.name.trim() ? { name: v.debtor.name.trim(), address: addressOf(v.debtor) } : null,
    // the form's sender fields start from the sender profile and can be edited
    sender: {
      name: v.sender.name.trim() || senderProfile?.name || input.businessName,
      tradingName: senderProfile?.tradingName ?? null,
      address: oneLine(v.sender) ?? senderProfile?.address ?? null,
      // 2-letter code, e.g. "NG"
      country: toCountryCode(v.sender.country) || senderProfile?.country || null,
      email: senderProfile?.email ?? null,
      phone: senderProfile?.phone ?? null,
    },
    documents: docs.map((d) => ({ id: d.documentId!, kind: d.type!, number: d.number.trim() })),
  };
}
