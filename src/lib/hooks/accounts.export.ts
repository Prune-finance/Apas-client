/* eslint-disable react-hooks/exhaustive-deps */
import { IParams } from "@/lib/schema";
import { sanitizedQueryParams, downloadFileFromUrl } from "../utils";
import { exportAdminAllAccounts, exportAdminDefaultAccounts, exportAdminIssuedAccounts, exportAdminPayoutAccounts } from "@/lib/api/accounts";

interface AccountExportResult {
  url: string;
  key: string;
  filename: string;
  expiresInSeconds: number;
}

async function openAccountExportUrl(promise: Promise<{ data: { data: AccountExportResult } }>) {
  const { data } = await promise;
  await downloadFileFromUrl(data.data.url, data.data.filename || "export");
}

export function exportBusinessAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminDefaultAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportAllAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminAllAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportIssuedAdminAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminIssuedAccounts({ params: sanitizedQueryParams(params) }));
}

export function exportPayoutAdminAccounts(params: IParams) {
  return openAccountExportUrl(exportAdminPayoutAccounts({ params: sanitizedQueryParams(params) }));
}
