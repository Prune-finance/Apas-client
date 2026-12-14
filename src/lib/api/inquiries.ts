import type { AxiosRequestConfig } from "axios";
import { payoutsApi, PathPart } from "./clients";

/** GET /admin/inquiries?${params} */
export const fetchAdminInquiries = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => payoutsApi.get(`/admin/inquiries?${params}`, config);

/** GET /admin/inquiries/${id} */
export const fetchAdminInquiry = (id: PathPart, config?: AxiosRequestConfig) =>
  payoutsApi.get(`/admin/inquiries/${id}`, config);

/** GET /payout/inquiries/${id} */
export const fetchInquiry = (id: PathPart, config?: AxiosRequestConfig) =>
  payoutsApi.get(`/payout/inquiries/${id}`, config);

/** GET /payout/inquiries */
export const fetchInquiryList = (config?: AxiosRequestConfig) =>
  payoutsApi.request({ url: "/payout/inquiries", ...config });
