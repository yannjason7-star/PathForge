"use client";

import { Download } from "lucide-react";
import { usePwa } from "@/components/pwa/PwaProvider";

/**
 * Compact header/footer install trigger. Only rendered when the browser
 * fires `beforeinstallprompt` and the app is not yet installed.
 */
export default function InstallAppButton({ className }: { className?: string }) {
  const { canInstall, install } = usePwa();
  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void install()}
      title="Installer l’application PathForge"
      className={
        className ??
        "hidden h-10 items-center gap-2 rounded-xl border border-[#087f71]/25 bg-[#e6f2f1] px-3 text-xs font-bold text-[#087f71] transition-all duration-200 hover:border-[#087f71]/50 hover:bg-[#d9eeeb] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 md:inline-flex"
      }
    >
      <Download size={15} aria-hidden="true" />
      <span className="hidden lg:inline">Installer l’app</span>
    </button>
  );
}
