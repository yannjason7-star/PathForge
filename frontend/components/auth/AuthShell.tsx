import Link from "next/link";
import { ArrowUpRight, Building2, GraduationCap, ShieldCheck, Users } from "lucide-react";

type AuthShellProps = {
  kicker: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  panelTitle?: string;
  panelDescription?: string;
};

const PANEL_PILLARS = [
  {
    icon: Users,
    label: "Mentorat individuel",
    description: "Un accompagnateur dédié, des jalons clairs, un suivi continu.",
  },
  {
    icon: GraduationCap,
    label: "Formations actionnables",
    description: "Des parcours courts avec quiz et progression mesurable.",
  },
  {
    icon: Building2,
    label: "Synergies B2B",
    description: "Des mises en relation qualifiées avec les entreprises partenaires.",
  },
];

/**
 * Shared auth layout: light canvas + ambient glows on the left,
 * deep navy value panel on the right. Used by login, register,
 * forgot-password, reset-password and the pending screen.
 */
export default function AuthShell({
  kicker,
  title,
  description,
  children,
  footer,
  panelTitle = "Le bon accompagnement change la trajectoire.",
  panelDescription =
    "PathForge réunit dans un seul cockpit le mentorat, les formations et les synergies B2B qui font passer un projet d’idée à entreprise.",
}: AuthShellProps) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f4f6fb]">
      {/* Ambient brand glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-[-10%] h-72 w-72 rounded-full bg-[#087f71] opacity-15 blur-3xl" />
        <div className="absolute bottom-[-15%] right-[38%] h-80 w-80 rounded-full bg-[#c5a059] opacity-15 blur-3xl" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-[1440px] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
        <section className="flex flex-col justify-center px-5 py-10 sm:px-8 lg:px-14 lg:py-12">
          <div className="mx-auto w-full max-w-[440px] animate-in fade-in slide-in-from-bottom-3 duration-300">
            <Link
              href="/"
              className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087f71] text-sm font-bold text-white shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
                PF
              </span>
              <span className="flex flex-col">
                <span className="text-[17px] font-bold leading-none tracking-tight text-[#081e2c]">
                  PathForge
                </span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#758396]">
                  Incubation &amp; mentorat
                </span>
              </span>
            </Link>

            <div className="mt-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#e7edf3] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#087f71] shadow-sm">
                {kicker}
              </span>
              <h1 className="mt-5 text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-[#081e2c] sm:text-[38px]">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#758396]">{description}</p>
            </div>

            <div className="mt-8 rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm sm:p-7">
              {children}
            </div>

            {footer ? <div className="mt-6 text-center text-xs text-[#758396]">{footer}</div> : null}
          </div>
        </section>

        <aside className="hidden px-4 py-6 lg:block lg:pr-6">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] bg-[#081e2c] p-10 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#087f71] opacity-30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-[#c5a059] opacity-15 blur-3xl"
            />

            <div className="relative flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#c5a059]">
                PathForge
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
                <ShieldCheck size={12} aria-hidden="true" />
                Accès sécurisé
              </span>
            </div>

            <div className="relative">
              <h2 className="max-w-[360px] text-[34px] font-bold leading-[1.08] tracking-[-0.04em]">
                {panelTitle}
              </h2>
              <p className="mt-4 max-w-[340px] text-sm leading-relaxed text-white/65">
                {panelDescription}
              </p>

              <ul className="mt-8 space-y-3">
                {PANEL_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <li
                      key={pillar.label}
                      className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 transition-all duration-200 hover:border-[#087f71]/50 hover:bg-white/[0.07]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#087f71]/20 text-[#5fd3c1] transition-transform duration-200 group-hover:scale-105">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-white">
                          {pillar.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-white/55">
                          {pillar.description}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="relative flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-white/45">
              <span>PathForge · Plateforme d’incubation</span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-md text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c5a059]/60"
              >
                Découvrir le programme
                <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
