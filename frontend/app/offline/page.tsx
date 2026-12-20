import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, WifiOff } from "lucide-react";
import OfflineRetryButton from "@/components/pwa/OfflineRetryButton";

export const metadata: Metadata = {
  title: "Hors ligne | PathForge",
  description: "Vous êtes momentanément hors ligne. Reconnectez-vous pour retrouver votre cockpit PathForge.",
};

export default function OfflinePage() {
  return (
    <main className="pf-canvas relative flex min-h-dvh items-center justify-center overflow-hidden p-4">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#087f71]/15 blur-3xl pf-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#c5a059]/15 blur-3xl pf-drift pf-drift-slow"
      />

      <section className="page-enter relative w-full max-w-md rounded-3xl border border-[#e7edf3] bg-white/90 p-8 text-center shadow-[0_30px_80px_-40px_rgba(8,30,44,0.45)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#081e2c] text-[#8fe4d6] shadow-lg shadow-[#081e2c]/20">
          <WifiOff size={28} aria-hidden="true" />
        </div>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.18em] text-[#087f71]">
          Mode hors ligne
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#081e2c]">
          Vous êtes momentanément déconnecté
        </h1>
        <p className="mt-3 text-sm font-medium leading-relaxed text-[#758396]">
          Les ressources déjà consultées restent disponibles. Reconnectez-vous à Internet
          pour reprendre votre incubation là où vous l’avez laissée.
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <OfflineRetryButton />
          <Link
            href="/"
            prefetch
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white px-5 text-sm font-bold text-[#081e2c] transition-all duration-150 hover:bg-[#f4f6fb] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Accueil PathForge
          </Link>
        </div>
      </section>
    </main>
  );
}
