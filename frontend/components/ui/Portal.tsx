"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * Hydration-safe "is browser" flag (no setState-in-effect needed).
 * Returns false during SSR and the hydration pass, true afterwards.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

/**
 * Renders children into document.body so fixed overlays escape any
 * backdrop-filter / transform containing block (e.g. sticky headers).
 */
export default function Portal({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  if (!isClient) return null;
  return createPortal(children, document.body);
}
