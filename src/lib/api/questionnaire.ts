import type { AxiosRequestConfig } from "axios";
import { PathPart, authApi, questionnaireApi } from "./clients";

type Id = string | number | undefined | null;
const resume = (token: string | null | undefined) => ({
  headers: { "X-Resume-Token": token },
});

/** GET /business/questionnaire/reference-data?include=… (bands, services, currencies) */
export const fetchReferenceData = (include: string) =>
  questionnaireApi.get("/business/questionnaire/reference-data", {
    params: { include },
  });

/** POST /business/questionnaire/check: whether an email already has a questionnaire. */
export const checkQuestionnaireEmail = (body: { email: unknown }) =>
  questionnaireApi.post("/business/questionnaire/check", body);

/** POST /business/questionnaire/resume-link */
export const sendResumeLink = (body: { email: unknown }) =>
  questionnaireApi.post("/business/questionnaire/resume-link", body);

/** POST /business/questionnaire: starts one. */
export const createQuestionnaire = (body: unknown) =>
  questionnaireApi.post("/business/questionnaire", body);

/** GET /business/questionnaire/:id with the resume token */
export const fetchQuestionnaire = (id: Id, token: string | null | undefined) =>
  questionnaireApi.get(`/business/questionnaire/${id}`, {
    params: { token },
    ...resume(token),
  });

/** PATCH /business/questionnaire/:reference/sections/:section */
export const saveQuestionnaireSection = (
  reference: Id,
  section: number | string,
  body: unknown,
  token: string | null | undefined,
) =>
  questionnaireApi.patch(
    `/business/questionnaire/${reference}/sections/${section}`,
    body,
    resume(token),
  );

/** POST /business/questionnaire/:reference/sections/:section/complete */
export const completeQuestionnaireSection = (
  reference: Id,
  section: number | string,
  body: unknown,
  token: string | null | undefined,
) =>
  questionnaireApi.post(
    `/business/questionnaire/${reference}/sections/${section}/complete`,
    body,
    resume(token),
  );

/** POST /business/questionnaire/:reference/submit */
export const submitQuestionnaire = (
  reference: Id,
  token: string | null | undefined,
) =>
  questionnaireApi.post(
    `/business/questionnaire/${reference}/submit`,
    {},
    resume(token),
  );

/** GET /onboarding/get-questionnaire-by-id/:id (auth service) */
export const fetchOnboardingByQuestionnaire = (
  id: Id,
  config?: AxiosRequestConfig,
) =>
  authApi.request({
    url: `/onboarding/get-questionnaire-by-id/${id}`,
    ...config,
  });

// Admin dashboard

/** GET /business/questionnaire/reference-data */
export const fetchQuestionnaireReferenceData = (config?: AxiosRequestConfig) =>
  questionnaireApi.get("/business/questionnaire/reference-data", config);
