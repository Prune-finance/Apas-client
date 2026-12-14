// Transaction statuses: labels, tones and the API's names.
// ─── Statuses ───

export type StatusKey =
  | "LOGGED"
  | "PENDING"
  | "PENDING_AUTHORISATION"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REJECTED"
  | "CANCELLED"
  | "RETURNED";

export type Tone =
  "accent" | "warning" | "info" | "success" | "danger" | "neutral" | "purple";

export const STATUS: Record<StatusKey, { label: string; tone: Tone }> = {
  LOGGED: { label: "Logged", tone: "accent" },
  PENDING: { label: "Pending", tone: "warning" },
  PENDING_AUTHORISATION: { label: "Pending authorisation", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "info" },
  COMPLETED: { label: "Completed", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
  REJECTED: { label: "Rejected", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  RETURNED: { label: "Returned", tone: "purple" },
};

/** What the API calls each status (the old endpoint says CONFIRMED for completed) */
export const STATUS_API: Record<StatusKey, string> = {
  LOGGED: "LOGGED",
  PENDING: "PENDING",
  PENDING_AUTHORISATION: "PENDING_AUTHORISATION",
  PROCESSING: "PROCESSING",
  COMPLETED: "CONFIRMED",
  FAILED: "FAILED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
  RETURNED: "RETURNED",
};

/** The status pills over the table, in order (Figma: All, Pending, Processing, Completed, Failed) */
export const STATUS_PILLS = [
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
] as const;

/** Every status, for the Filter panel */
export const STATUS_FILTER_OPTIONS = (Object.keys(STATUS) as StatusKey[]).map(
  (k) => ({
    value: k,
    label: STATUS[k].label,
  }),
);

// ─── Counts for the cards and pills ───

/** The statuses counted: the pills, and Failed · Rejected · Returned for "Needs attention" */
export const COUNTED = [
  "PENDING",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "REJECTED",
  "RETURNED",
] as const;

export type Counted = (typeof COUNTED)[number];
