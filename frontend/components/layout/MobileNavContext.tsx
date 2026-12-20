"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type MobileNavValue = {
  open: boolean;
  openNav: () => void;
  closeNav: () => void;
  toggleNav: () => void;
};

const MobileNavContext = createContext<MobileNavValue | null>(null);

const fallbackValue: MobileNavValue = {
  open: false,
  openNav: () => {},
  closeNav: () => {},
  toggleNav: () => {},
};

/**
 * Shares the off-canvas mobile navigation state between a dashboard layout,
 * its sidebar drawer and its header hamburger button.
 */
export function MobileNavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const openNav = useCallback(() => setOpen(true), []);
  const closeNav = useCallback(() => setOpen(false), []);
  const toggleNav = useCallback(() => setOpen((previous) => !previous), []);

  const value = useMemo<MobileNavValue>(
    () => ({ open, openNav, closeNav, toggleNav }),
    [open, openNav, closeNav, toggleNav],
  );

  return <MobileNavContext.Provider value={value}>{children}</MobileNavContext.Provider>;
}

export function useMobileNav(): MobileNavValue {
  return useContext(MobileNavContext) ?? fallbackValue;
}
