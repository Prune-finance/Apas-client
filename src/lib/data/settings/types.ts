// Account Settings → Business: GET / PATCH /v2/settings/business,
// POST / DELETE /v2/settings/business/logo (all answer with the same object).

export type BusinessDocumentStatus = "APPROVED" | "PENDING" | "REJECTED" | (string & {});

export interface BusinessDocument {
  kind: string;
  name: string;
  issuer?: string | null;
  uploadedAt?: string | null;
  status: BusinessDocumentStatus;
}

export interface BusinessAddress {
  street: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
}

export interface BusinessSettings {
  logoUrl: string | null;
  registeredName: string | null;
  registrationNumber: string | null;
  registeredOn: string | null;
  tradingName: string | null;
  industry: string | null;
  website: string | null;
  address: BusinessAddress | null;
  verification: {
    verified: boolean;
    approvedAt: string | null;
    tier: { key: string; name: string } | null;
    documents: BusinessDocument[];
  } | null;
  /** false: the user can't change the business details (fields stay locked) */
  canEdit: boolean;
}

/** PATCH /v2/settings/business */
export interface BusinessSettingsBody {
  tradingName: string;
  industry: string;
  website: string;
  street: string;
  city: string;
  state: string;
}

export const INDUSTRIES = [
  "Agriculture",
  "Construction",
  "Education",
  "Energy",
  "Financial services",
  "Healthcare",
  "Hospitality",
  "Import and export",
  "Logistics",
  "Manufacturing",
  "Media",
  "Professional services",
  "Real estate",
  "Retail",
  "Technology",
  "Other",
];

// Account Settings → Limits: GET /v2/settings/limits. Amounts are decimal strings.
export interface LimitWindow {
  limit: string;
  used: string;
  left: string;
  resetsAt: string | null;
}

export interface LimitsSettings {
  tier: { key: string; name: string } | null;
  verified: boolean;
  currency: string;
  perTransfer: string;
  today: LimitWindow;
  month: LimitWindow;
  /** the business's timezone: the windows reset at midnight there */
  timezone: string | null;
}
