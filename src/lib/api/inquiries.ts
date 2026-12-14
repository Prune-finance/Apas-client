import type { AxiosRequestConfig } from "axios";
import { PathPart, payoutsApi } from "./clients";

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

// Admin dashboard

/** PATCH /admin/inquiries/:id/:action */
export const updateAdminInquiryStatus = (
  id: PathPart,
  action: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => payoutsApi.patch(`/admin/inquiries/${id}/${action}`, body, config);

/** POST /admin/upload */
export const uploadInquiryFile = (
  body?: unknown,
  config?: AxiosRequestConfig,
) => payoutsApi.post("/admin/upload", body, config);

/** PUT /admin/inquiries/:id/message */
export const sendAdminInquiryMessage = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => payoutsApi.put(`/admin/inquiries/${id}/message`, body, config);
