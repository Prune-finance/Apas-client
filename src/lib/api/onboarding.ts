import type { AxiosRequestConfig } from "axios";
import { authApi, questionnaireApi } from "./clients";

type Id = string | number | undefined;

/** POST /business/onboarding/auth/signup */
export const onboardingSignup = (body: unknown) =>
  questionnaireApi.post("/business/onboarding/auth/signup", body);

/** GET /business/onboarding/files/:id: a document's url, name and type. */
export const fetchOnboardingFile = (id: Id) =>
  questionnaireApi.get(`/business/onboarding/files/${id}`);

/** POST /business/onboarding/documents/:id/replace */
export const replaceOnboardingDocument = (id: Id, formData: FormData) =>
  questionnaireApi.post(
    `/business/onboarding/documents/${id}/replace`,
    formData,
  );

/** POST /onboarding/consent (auth service) */
export const submitOnboardingConsent = (config?: AxiosRequestConfig) =>
  authApi.request({ url: "/onboarding/consent", ...config });

/** GET /business/onboarding/reference-data */
export const fetchOnboardingReferenceData = (config?: AxiosRequestConfig) =>
  questionnaireApi.request({
    url: "/business/onboarding/reference-data",
    ...config,
  });

/** GET /business/onboarding/profile */
export const fetchOnboardingProfile = (config?: AxiosRequestConfig) =>
  questionnaireApi.request({ url: "/business/onboarding/profile", ...config });
