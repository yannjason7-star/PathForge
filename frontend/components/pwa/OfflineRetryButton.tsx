"use client";

import { RefreshCw } from "lucide-react";

export default function OfflineRetryButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#087f71] px-5 text-sm font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#066459] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
    >
      <RefreshCw size={16} aria-hidden="true" />
      Réessayer
    </button>
  );
}
