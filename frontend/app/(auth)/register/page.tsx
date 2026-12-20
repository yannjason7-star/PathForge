import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import RegisterWizard from "@/components/auth/RegisterWizard";

export const metadata: Metadata = {
  title: "Postuler à l’incubation | PathForge",
  description:
    "Déposez votre dossier PathForge en deux étapes : identifiants, puis dossier de projet. Brouillon conservé automatiquement.",
};

export default function RegisterPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f4f6fb] font-sans text-[#081e2c]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-28 -top-24 h-80 w-80 rounded-full bg-[#087f71] opacity-15 blur-3xl" />
        <div className="absolute -left-24 bottom-[-10%] h-80 w-80 rounded-full bg-[#c5a059] opacity-15 blur-3xl" />
      </div>

      <header className="relative border-b border-[#e7edf3]/80 bg-[#f4f6fb]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            className="group flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087f71] text-[13px] font-bold text-white shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
              PF
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[17px] font-bold tracking-[-0.03em] text-[#081e2c]">PathForge</span>
              <span className="mt-1 hidden text-[8.5px] font-semibold uppercase tracking-[0.18em] text-[#758396] sm:block">
                Candidature à l’incubation
              </span>
            </span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-[#081e2c] transition-colors duration-200 hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Déjà un compte
            <ArrowUpRight size={14} aria-hidden="true" className="text-[#087f71]" />
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-10 sm:px-8">
        <div className="mb-7 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#e7edf3] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#c5a059] shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c5a059]" aria-hidden="true" />
            Candidatures ouvertes
          </span>
          <h1 className="mt-4 text-[30px] font-bold leading-[1.1] tracking-[-0.04em] text-[#081e2c] sm:text-[38px]">
            Rejoignez le programme PathForge.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#758396]">
            Deux étapes suffisent : créez vos identifiants, puis composez votre dossier. Votre
            progression est enregistrée automatiquement.
          </p>
        </div>

        <RegisterWizard />

        <p className="mt-8 flex items-center justify-center gap-1.5 text-[10.5px] text-[#758396]">
          <ShieldCheck size={12} aria-hidden="true" className="text-[#087f71]" />
          Données chiffrées en transit · Accès cloisonné par rôle · Aucun mot de passe stocké en local
        </p>
      </main>
    </div>
  );
}

