import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi, questionnaireApi } from "./clients";

/** GET /admin/onboardings */
export const fetchOnboardings = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/admin/onboardings", ...config });

/** GET /business/questionnaire/admin */
export const fetchQuestionnaires = (config?: AxiosRequestConfig) =>
  questionnaireApi.request({ url: "/business/questionnaire/admin", ...config });

/** GET /business/questionnaire/admin/stats */
export const fetchQuestionnaireStats = (config?: AxiosRequestConfig) =>
  questionnaireApi.request({
    url: "/business/questionnaire/admin/stats",
    ...config,
  });

/** GET /admin/onboardings/${id} */
export const fetchOnboarding = (id: PathPart, config?: AxiosRequestConfig) =>
  authApi.request({ url: `/admin/onboardings/${id}`, ...config });

/** GET /business/questionnaire/admin/${reference} */
export const fetchAdminQuestionnaire = (
  reference: PathPart,
  config?: AxiosRequestConfig,
) =>
  questionnaireApi.request({
    url: `/business/questionnaire/admin/${reference}`,
    ...config,
  });

// Admin dashboard

/** GET /admin/onboardings:path/:id/link */
export const sendOnboardingLink = (
  path: PathPart,
  id: PathPart,
  config?: AxiosRequestConfig,
) => authApi.get(`/admin/onboardings${path}/${id}/link`, config);

/** PATCH /admin/onboardings/questionnaire/:id/:action */
export const reviewQuestionnaireProfile = (
  id: PathPart,
  action: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/onboardings/questionnaire/${id}/${action}`, body, config);

/** PATCH /admin/onboardings/:id/approve-documents */
export const approveOnboardingDocuments = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/onboardings/${id}/approve-documents`, body, config);

/** PATCH /admin/onboardings/:id/update-directors */
export const updateOnboardingDirectors = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/onboardings/${id}/update-directors`, body, config);

/** PATCH /admin/onboardings/:id/update-shareholders */
export const updateOnboardingShareholders = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/onboardings/${id}/update-shareholders`, body, config);

/** PATCH /admin/onboardings/:id/:action */
export const reviewOnboarding = (
  id: PathPart,
  action: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.patch(`/admin/onboardings/${id}/${action}`, body, config);

/** POST /admin/onboardings/create-business-profile (for useAxios: pass `request`) */
export const createBusinessProfile = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/admin/onboardings/create-business-profile", method: "POST", ...config });

/** POST /admin/onboardings/:id/additional-documents */
export const requestAdditionalDocuments = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => authApi.post(`/admin/onboardings/${id}/additional-documents`, body, config);

/** PATCH /business/onboarding/admin/:reference/sections/1 */
export const updateOnboardingOverview = (
  reference: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.patch(`/business/onboarding/admin/${reference}/sections/1`, body, config);

/** POST /business/onboarding/admin/:reference/approve */
export const approveOnboardingBusiness = (
  reference: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/onboarding/admin/${reference}/approve`, body, config);

/** POST /business/onboarding/admin/:reference/hand-over */
export const handOverOnboarding = (
  reference: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/onboarding/admin/${reference}/hand-over`, body, config);

/** POST /business/onboarding/admin/:reference/reject */
export const rejectOnboardingBusiness = (
  reference: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/onboarding/admin/${reference}/reject`, body, config);

/** POST /business/questionnaire/admin/:id/onboarding-link */
export const sendQuestionnaireOnboardingLink = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/questionnaire/admin/${id}/onboarding-link`, body, config);

/** POST /business/questionnaire/admin/:id/onboarding-link/resend */
export const resendQuestionnaireOnboardingLink = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/questionnaire/admin/${id}/onboarding-link/resend`, body, config);

/** POST /business/questionnaire/admin/:id/reject */
export const rejectQuestionnaire = (
  id: PathPart,
  body?: unknown,
  config?: AxiosRequestConfig,
) => questionnaireApi.post(`/business/questionnaire/admin/${id}/reject`, body, config);
