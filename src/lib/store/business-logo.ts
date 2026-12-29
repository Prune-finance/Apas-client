import { create } from "zustand";

/**
 * The company logo the header shows. Settings → Business sets it when it loads,
 * uploads or removes the logo; the header fetches it once when nothing has.
 * Not persisted: a logo link can expire, and another sign-in is another business.
 */
const BusinessLogo = create<{
  logoUrl: string | null;
  /** set once known, even when there's no logo, so it isn't fetched again */
  known: boolean;
  setLogo: (logoUrl: string | null) => void;
}>()((set) => ({
  logoUrl: null,
  known: false,
  setLogo: (logoUrl) => set({ logoUrl: logoUrl || null, known: true }),
}));

export default BusinessLogo;
