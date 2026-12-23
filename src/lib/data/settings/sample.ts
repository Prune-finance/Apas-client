// SAMPLE DATA for Account Settings → Security (16473:191993).
// The sessions endpoints aren't wired yet: the tab shows
// these with a "sample data" note while its flag is true. Swap each for the API
// call when it lands, then set the flag to false.

/** Security tab: "Where you're signed in" and the team-wide 2-step setting. */
export const SAMPLE_SESSIONS = true;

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
