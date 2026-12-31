import type { TransferValues } from "@/components/send-money/forms/transferForm";
import { savedToForm } from "@/lib/data/beneficiaries/savedBeneficiary";
import type { BeneficiaryFormValues, SavedBeneficiary } from "@/lib/data/beneficiaries/types";
import type { Transfer } from "./types";

// A saved transfer back on the Send Money form (/send-money?transfer=<id>):
// a draft to edit, or one authorised and waiting for payment.

const text = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

/** The step it opens on: the form for a draft, Review and Pay once authorised; null for anything later. */
export function resumeStep(status: string): 0 | 1 | null {
  const s = status.toUpperCase();
  if (s === "DRAFT") return 0;
  if (s === "AWAITING_PAYMENT" || s === "PAYMENT_EXPIRED") return 1;
  return null;
}

/** USD: the extra sections were filled in. */
export const hasExtras = (t: Transfer) =>
  !!(t.intermediaryBank || t.ultimateDebtor || t.beneficiary?.bankAddress || t.beneficiary?.bankCountry);

/** The form's values from the transfer, except the beneficiary (see beneficiaryFormOf). */
export function resumeValues(t: Transfer, current: TransferValues): TransferValues {
  const b = t.beneficiary;
  const i = t.intermediaryBank;
  const d = t.ultimateDebtor;
  return {
    ...current,
    narration: text(t.narration),
    bank: { address: text(b?.bankAddress), country: text(b?.bankCountry) },
    intermediary: i
      ? { ...current.intermediary, bankName: text(i.bankName), bic: text(i.bic), accountNumber: text(i.accountNumber), country: text(i.country) }
      : current.intermediary,
    debtor: d
      ? {
          name: text(d.name),
          line1: text(d.address?.line1),
          line2: text(d.address?.line2),
          city: text(d.address?.city),
          postalCode: text(d.address?.postalCode),
          country: text(d.address?.country),
        }
      : current.debtor,
    // the sender's address was saved as one line: it goes back in line 1 as it was
    sender: {
      ...current.sender,
      name: text(t.sender?.name),
      line1: text(t.sender?.address),
      line2: "",
      city: "",
      postalCode: "",
      country: text(t.sender?.country),
    },
  };
}

/** The beneficiary card's values, read the way a saved beneficiary is. */
export function beneficiaryFormOf(
  t: Transfer,
  ngnBanks: Parameters<typeof savedToForm>[2] = [],
): BeneficiaryFormValues {
  const b = t.beneficiary;
  const company = b.type === "COMPANY";
  const [first, ...rest] = text(b.accountName).trim().split(/\s+/);
  const saved: SavedBeneficiary = {
    id: b.savedBeneficiaryId ?? "",
    alias: null,
    type: company ? "COMPANY" : "INDIVIDUAL",
    status: null,
    isFavorite: false,
    firstName: company ? null : first ?? "",
    lastName: company ? null : rest.join(" "),
    companyName: company ? text(b.accountName) : null,
    accountHolderAddress: null,
    accountIban: b.iban,
    accountNumber: b.accountNumber,
    bankName: b.bankName,
    countryCode: b.address?.country ?? null,
    mobileOperator: null,
    routingNumber: b.routingNumber,
    sortCode: b.sortCode,
    swiftBic: b.swiftBic,
    walletId: null,
    address: b.address,
  };
  return savedToForm(saved, t.targetCurrency, ngnBanks).values;
}
