import type { AxiosRequestConfig } from "axios";
import { authApi, PathPart } from "./clients";

/** GET /admin/pricing-plans?${params} */
export const fetchPricingPlanList = (
  params: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/pricing-plans?${params}`, config);

/** GET /admin/pricing-plans/${id} */
export const fetchPricingPlan = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.get(`/admin/pricing-plans/${id}`, config);
