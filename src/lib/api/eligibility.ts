import type { AxiosRequestConfig } from "axios";
import { authApi, questionnaireApi, PathPart } from "./clients";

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
