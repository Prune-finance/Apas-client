// One send-money transfer as the transaction details page shows it
// (Figma 15791:300513), from GET /send-money/transfers/:id.
import dayjs from "dayjs";
import type { TimelineStep } from "@/components/send-money/PaymentStatus";
import type { Transfer } from "@/lib/data/send-money/types";
import type { BeneficiaryRequest } from "@/lib/data/beneficiaries/types";

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);
const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

const regions = typeof Intl !== "undefined" && "DisplayNames" in Intl ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
/** "GB" → "United Kingdom" (the code when the browser doesn't know it) */
export function countryName(code: unknown) {
  const c = str(code);
  if (!c) return "";
  try {
    return regions?.of(c.toUpperCase()) ?? c;
  } catch {
    return c;
  }
}

/** "09:10 AM - 22 Apr, 2025", as the design writes times */
export const stamp = (at: unknown) => {
  const d = dayjs(str(at));
  return str(at) && d.isValid() ? d.format("hh:mm A - DD MMM, YYYY") : "";
};

type Address = { line1?: string; line2?: string | null; city?: string; postalCode?: string; country?: string } | null | undefined;
export const addressLine = (a: Address) =>
  a ? [a.line1, a.line2, a.city, a.postalCode, countryName(a.country)].map(str).filter(Boolean).join(", ") : "";

/** The amounts: the side the sender fixed is `amount`; the other comes once it's priced */
export function amountsOf(t: Transfer) {
  const x = t as unknown as Record<string, unknown>;
  const f = obj(t.figures);
  const amount = num(t.amount);
  const pick = (...vals: unknown[]) => vals.map(num).find((n) => !Number.isNaN(n)) ?? NaN;
  return {
    send: pick(f.sendAmount, x.sendAmount, t.fixedSide === "SEND" ? amount : NaN),
    receive: pick(f.receiveAmount, x.receiveAmount, t.fixedSide === "RECEIVE" ? amount : NaN),
    transferFee: pick(obj(f.transferFee).amount),
    bankFee: pick(obj(f.bankFee).amount),
    totalDebit: pick(f.totalDebit, x.totalDebit),
    rate: str(f.displayRate) || str(x.displayRate),
    feeCurrency: str(f.currency) || t.sourceCurrency,
  };
}

/** "₦2,000,000.00", as the design writes amounts */
export function money2(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${amount.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  }
}

const moneyOr = (n: number, currency: string, fallback = "") => (Number.isNaN(n) ? fallback : money2(n, currency));

const DONE = ["COMPLETED", "COMPLETE", "DONE", "SUCCESS", "SUCCESSFUL"];
const CURRENT = ["CURRENT", "IN_PROGRESS", "ACTIVE", "FAILED"];
const STOPPED = ["FAILED", "CANCELLED", "REFUNDED", "PAYMENT_EXPIRED"];

/** The API's timeline for the Status card: done, the one it's on, then the rest */
export function timelineOf(t: Transfer): TimelineStep[] {
  let currentSet = false;
  // a completed transfer has passed every step
  if (t.status.toUpperCase() === "COMPLETED")
    return (t.timeline ?? []).map((s) => ({ title: s.label, time: stamp(s.at) || undefined, state: "done" as const }));
  const steps = (t.timeline ?? []).map((s) => {
    const up = (s.status ?? "").toUpperCase();
    const state: TimelineStep["state"] = DONE.includes(up) || (!!s.at && !CURRENT.includes(up)) ? "done" : CURRENT.includes(up) ? "current" : "upcoming";
    if (state === "current") currentSet = true;
    return { title: s.label, time: stamp(s.at) || undefined, state };
  });
  // nothing marked current: the first step not done yet is the one it's on
  if (!currentSet && !STOPPED.includes(t.status.toUpperCase())) {
    const next = steps.find((s) => s.state === "upcoming");
    if (next) next.state = "current";
  }
  return steps;
}

const stepAt = (t: Transfer, key: string) => (t.timeline ?? []).find((s) => s.key === key)?.at ?? null;

export type Field = { label: string; value: string; wide?: boolean };

/** Payment summary (3 columns) */
export function summaryOf(t: Transfer): Field[] {
  const a = amountsOf(t);
  return [
    { label: "You sent", value: moneyOr(a.send, t.sourceCurrency) },
    { label: "Recipient gets", value: moneyOr(a.receive, t.targetCurrency) },
    { label: "Exchange rate", value: a.rate },
    { label: "Transfer fee", value: moneyOr(a.transferFee, a.feeCurrency) },
    { label: "Bank fee", value: moneyOr(a.bankFee, a.feeCurrency) },
    { label: "Total debit", value: moneyOr(a.totalDebit, a.feeCurrency) },
    { label: "Submitted", value: stamp(t.paymentConfirmedAt ?? stepAt(t, "DEPOSIT_SUBMITTED")) },
    { label: "Completed", value: stamp(stepAt(t, "COMPLETED")) },
    { label: "Transaction ID", value: t.id },
  ];
}

/** Beneficiary card; the address and narration take a full row */
export function beneficiaryOf(t: Transfer): Field[] {
  const b = t.beneficiary;
  return [
    { label: "Beneficiary name", value: str(b?.accountName) },
    { label: "Bank", value: str(b?.bankName) },
    { label: "BIC/SWIFT", value: str(b?.swiftBic) },
    { label: "IBAN", value: str(b?.iban) },
    { label: "Account number", value: str(b?.accountNumber) },
    ...(str(b?.sortCode) ? [{ label: "Sort code", value: str(b?.sortCode) }] : []),
    ...(str(b?.routingNumber) ? [{ label: "Routing number", value: str(b?.routingNumber) }] : []),
    { label: "Bank address", value: [str(b?.bankAddress), countryName(b?.bankCountry)].filter(Boolean).join(", ") },
    { label: "Beneficiary address", value: addressLine(b?.address), wide: true },
    { label: "Narration", value: str(t.narration), wide: true },
  ];
}

/** The three small cards: intermediary bank, ultimate debtor, sender */
export function partiesOf(t: Transfer): { title: string; fields: Field[] }[] {
  const i = t.intermediaryBank;
  const d = t.ultimateDebtor;
  const s = t.sender;
  return [
    {
      title: "Intermediary bank",
      fields: [
        { label: "Name", value: str(i?.bankName) },
        { label: "BIC", value: str(i?.bic) },
        { label: "Country", value: countryName(i?.country) },
      ],
    },
    {
      title: "Ultimate debtor",
      fields: [
        { label: "Name", value: str(d?.name) },
        { label: "Address", value: [str(d?.address?.line1), str(d?.address?.city)].filter(Boolean).join(", ") },
        { label: "Country", value: countryName(d?.address?.country) },
      ],
    },
    {
      title: "Sender",
      fields: [
        { label: "Name", value: str(s?.name) },
        { label: "Address", value: str(s?.address) },
        { label: "Country", value: countryName(s?.country) },
      ],
    },
  ];
}

/** POST /beneficiaries body from the transfer's beneficiary ("Save Beneficiary") */
export function beneficiaryRequestOf(t: Transfer): BeneficiaryRequest {
  const b = t.beneficiary;
  const [first, ...rest] = str(b.accountName).split(/\s+/);
  const a = b.address;
  const put = (v: unknown) => str(v) || undefined;
  return {
    currency: t.targetCurrency,
    type: b.type,
    ...(b.type === "COMPANY" ? { companyName: str(b.accountName) } : { firstName: first ?? "", lastName: rest.join(" ") }),
    accountIban: put(b.iban),
    accountNumber: put(b.accountNumber),
    sortCode: put(b.sortCode),
    routingNumber: put(b.routingNumber),
    swiftBic: put(b.swiftBic),
    bankName: put(b.bankName),
    ...(a?.line1 ? { address: { line1: a.line1, line2: put(a.line2), city: a.city, postalCode: put(a.postalCode), country: a.country } } : {}),
    ...(b.bankAddress || b.bankCountry ? { bank: { address: put(b.bankAddress), country: put(b.bankCountry) } } : {}),
  };
}

/** Send Money filled in with this transfer ("Repeat") */
export function repeatLink(t: Transfer) {
  const a = amountsOf(t);
  const q = new URLSearchParams({ from: t.sourceCurrency, to: t.targetCurrency });
  if (!Number.isNaN(a.send)) q.set("amount", String(a.send));
  if (t.beneficiary?.savedBeneficiaryId) q.set("beneficiary", t.beneficiary.savedBeneficiaryId);
  return `/send-money?${q.toString()}`;
}
