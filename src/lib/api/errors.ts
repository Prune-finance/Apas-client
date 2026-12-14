import axios from "axios";
import { parseError } from "@/lib/actions/auth";

/** The message for a failed call: validation `issues` first, else the API message. */
export function apiErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Try again.",
) {
  if (axios.isAxiosError(err)) {
    const issues = (err.response?.data as { issues?: { message?: string }[] })
      ?.issues;
    const fromIssues = issues?.map((i) => i.message).filter(Boolean);
    if (fromIssues?.length) return fromIssues.join(". ");
  }
  return parseError(err) || fallback;
}
