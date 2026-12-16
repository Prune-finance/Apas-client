import { IParams } from "@/lib/schema";
import { sanitizedQueryParams, downloadFileFromUrl } from "../utils";
import { exportAccountTransactionsFile, exportAllAccountTransactionsFile, exportCompanyAccountTransactionsFile, exportIssuedAccountTransactionsByIdFile, exportIssuedAccountTransactionsFile, exportOwnerAccountTransactionsFile, exportPayoutAccountTransactionsFile, exportPayoutTransactionsFile, exportUserAllTransactionsFile, exportUserBusinessTransactionsFile, exportUserIssuedAccountTransactionsFile, exportUserPayoutTransactionsFile } from "@/lib/api/transactions";

interface ExportResult {
  url: string;
  key: string;
  filename: string;
  expiresInSeconds: number;
}

async function openExportUrl(promise: Promise<{ data: { data: ExportResult } }>) {
  const { data } = await promise;
  await downloadFileFromUrl(data.data.url, data.data.filename || "export");
}

export function exportOwnerAccountTransactions(params: IParams) {
  return openExportUrl(
    exportOwnerAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportIssuedAccountTransactions(params: IParams) {
  return openExportUrl(
    exportIssuedAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportPayoutTransactions(params: IParams) {
  return openExportUrl(
    exportPayoutTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAllAccountTransactions(params: IParams) {
  return openExportUrl(
    exportAllAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

// Customer-side export functions
export function exportUserBusinessTransactions(params: IParams) {
  return openExportUrl(
    exportUserBusinessTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserIssuedAccountTransactions(params: IParams) {
  return openExportUrl(
    exportUserIssuedAccountTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserPayoutTransactions(params: IParams) {
  return openExportUrl(
    exportUserPayoutTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportUserAllTransactions(params: IParams) {
  return openExportUrl(
    exportUserAllTransactionsFile({
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportSingleUserAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminSingleAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportCompanyAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminPayoutAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportPayoutAccountTransactionsFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}

export function exportAdminIssuedAccountTransactions(accountID: string, params: IParams) {
  return openExportUrl(
    exportIssuedAccountTransactionsByIdFile(accountID, {
      params: sanitizedQueryParams(params),
    })
  );
}
