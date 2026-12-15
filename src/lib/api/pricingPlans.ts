import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi } from "./clients";

/** GET /admin/pricing-plans?${params} */
export const fetchPricingPlanList = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/pricing-plans?${params}`, config);

/** GET /admin/pricing-plans/${id} */
export const fetchPricingPlan = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/pricing-plans/${id}`, config);

// Admin dashboard

/** PATCH /admin/pricing-plan/:id */
export const updatePricingPlan = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/pricing-plan/${id}`, body, config);

/** POST /admin/pricing-plan */
export const createPricingPlan = (
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post("/admin/pricing-plan", body, config);
