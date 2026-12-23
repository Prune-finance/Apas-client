import { create } from "zustand";

/**
 * The dashboard's slide-over menu on phones and tablets. In the store, not
 * the layout, so a page's own top bar (e.g. Send Money on phones) can open it.
 */
interface NavState {
  opened: boolean;
  toggle: () => void;
  close: () => void;
}

export const NavStore = create<NavState>((set) => ({
  opened: false,
  toggle: () => set((s) => ({ opened: !s.opened })),
  close: () => set({ opened: false }),
}));
