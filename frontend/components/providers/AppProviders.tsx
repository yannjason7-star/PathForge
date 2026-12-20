"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";
import ToastProvider from "@/components/ui/ToastProvider";
import PwaProvider from "@/components/pwa/PwaProvider";

/**
 * Global client providers: honors the user's reduced-motion preference,
 * exposes animated toasts/confirm dialogs, and wires PWA installability.
 */
export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <PwaProvider>{children}</PwaProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
