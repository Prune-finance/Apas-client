// SAMPLE DATA for Account Settings (Security 16473:191993 · Limits 16473:191011).
// The sessions and limits endpoints aren't wired yet: each tab shows
// these with a "sample data" note while its flag is true. Swap each for the API
// call when it lands, then set the flag to false.

/** Security tab: "Where you're signed in" and the team-wide 2-step setting. */
export const SAMPLE_SESSIONS = true;
/** Limits tab: what the tier allows and how much is used. */
export const SAMPLE_LIMITS = true;

export interface SignedInSession {
  id: string;
  device: string;
  location: string;
  current: boolean;
}

export const SAMPLE_SESSION_LIST: SignedInSession[] = [
  { id: "s1", device: "Chrome on macOS", location: "Lagos, Nigeria", current: true },
  { id: "s2", device: "Chrome on Windows", location: "Lagos, Nigeria", current: false },
];

export interface TierLimits {
  perTransfer: number;
  perDay: number;
  perMonth: number;
}

export interface LimitsSummary {
  currency: string;
  current: TierLimits;
  next: TierLimits | null;
  nextTierName: string | null;
  usedToday: number;
  usedThisMonth: number;
  /** what the next tier asks for */
  requirements: string[];
}

export const SAMPLE_LIMITS_SUMMARY: LimitsSummary = {
  currency: "NGN",
  current: { perTransfer: 5_000_000, perDay: 5_000_000, perMonth: 200_000_000 },
  next: { perTransfer: 20_000_000, perDay: 50_000_000, perMonth: 500_000_000 },
  nextTierName: "Tier 2",
  usedToday: 3_500_000,
  usedThisMonth: 35_000_000,
  requirements: [
    "Certificate of Incorporation",
    "Memorandum and Articles of Association",
    "Tax Clearance Certificate",
  ],
};
