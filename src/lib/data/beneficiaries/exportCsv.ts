// Beneficiaries export: GET v2 /beneficiaries/export returns the rows as JSON
// (same shape as the list); this turns them into one CSV, whatever the mix of
// currencies, and downloads it.
import dayjs from "dayjs";
import type { SavedBeneficiary } from "./types";
import { savedCurrency, savedName } from "./savedBeneficiary";

type Address = { line1?: string; line2?: string; city?: string; state?: string; postalCode?: string; country?: string };

const addressText = (v: unknown) => {
  if (typeof v === "string") return v;
  if (!v || typeof v !== "object") return "";
  const a = v as Address;
  return [a.line1, a.line2, a.city, a.state, a.postalCode, a.country].filter(Boolean).join(", ");
};

const COLUMNS: { label: string; value: (b: SavedBeneficiary) => unknown }[] = [
  { label: "Name", value: savedName },
  { label: "Alias", value: (b) => b.alias },
  { label: "Type", value: (b) => (b.type === "COMPANY" ? "Business" : "Individual") },
  { label: "Status", value: (b) => b.status?.replace(/_/g, " ").toLowerCase() },
  { label: "Currency", value: (b) => savedCurrency(b) },
  { label: "Bank", value: (b) => b.bankName },
  { label: "Account number", value: (b) => b.accountNumber },
  { label: "IBAN", value: (b) => b.accountIban },
  { label: "Sort code", value: (b) => b.sortCode },
  { label: "Routing number", value: (b) => b.routingNumber },
  { label: "SWIFT/BIC", value: (b) => b.swiftBic },
  { label: "Wallet", value: (b) => b.walletId },
  { label: "Mobile operator", value: (b) => b.mobileOperator },
  { label: "Country", value: (b) => b.countryCode },
  { label: "Address", value: (b) => addressText(b.address ?? b.accountHolderAddress) },
  { label: "Added on", value: (b) => (b.createdAt ? dayjs(b.createdAt).format("YYYY-MM-DD") : "") },
];

/**
 * One CSV cell. Quoted when needed; a value starting with = + - @ (or a tab /
 * carriage return) gets a leading ' so a spreadsheet won't run it as a formula.
 */
function cell(v: unknown) {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function beneficiariesCsv(rows: SavedBeneficiary[]) {
  const lines = [COLUMNS.map((c) => cell(c.label)).join(",")];
  for (const b of rows) lines.push(COLUMNS.map((c) => cell(c.value(b))).join(","));
  // BOM so Excel reads names with accents correctly
  return "﻿" + lines.join("\r\n");
}

export function downloadBeneficiariesCsv(rows: SavedBeneficiary[], fileName: string) {
  const blob = new Blob([beneficiariesCsv(rows)], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
