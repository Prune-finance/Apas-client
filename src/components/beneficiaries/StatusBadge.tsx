import styles from "@/components/beneficiaries/styles/styles.module.scss";

// The API's statuses (e.g. PENDING_VERIFICATION); unknown ones are grey
const TONES: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  ACTIVE: "success",
  VERIFIED: "success",
  APPROVED: "success",
  PENDING: "warning",
  PENDING_VERIFICATION: "warning",
  IN_REVIEW: "warning",
  REJECTED: "danger",
  FAILED: "danger",
  BLOCKED: "danger",
};

/** "PENDING_VERIFICATION" → "Pending verification" */
export const statusLabel = (s: string) => {
  const words = s.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  return (
    <span className={styles.status} data-tone={TONES[status.toUpperCase()] ?? "neutral"}>
      {statusLabel(status)}
    </span>
  );
}
