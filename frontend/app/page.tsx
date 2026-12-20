import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarClock,
  Check,
  Compass,
  GraduationCap,
  Handshake,
  LineChart,
  Rocket,
  ShieldCheck,
  Users,
  Waypoints,
} from "lucide-react";

export const metadata: Metadata = {
  title: "PathForge — Incubation, mentorat & synergies B2B",
  description:
    "PathForge accompagne les porteurs de projets ambitieux : mentorat individuel, formations actionnables et mises en relation qualifiées, dans un seul cockpit.",
};

const NAV_LINKS = [
  { label: "Piliers", href: "#piliers" },
  { label: "Parcours", href: "#parcours" },
  { label: "Rôles", href: "#roles" },
];

/** Static so the page stays fully prerenderable (Cache Components). */
const COPYRIGHT_YEAR = 2026;

const CAPABILITIES = [
  { icon: Waypoints, label: "Cockpit unifié", detail: "Projet, jalons et livrables" },
  { icon: ShieldCheck, label: "Accès par rôle", detail: "Incubé, mentor, entreprise" },
  { icon: CalendarClock, label: "Suivi continu", detail: "Sessions et décisions tracées" },
  { icon: LineChart, label: "Progression lisible", detail: "Indicateurs partagés" },
];

const PILLARS = [
  {
    icon: Users,
    title: "Mentorat individuel",
    description:
      "Un mentor expérimenté suit votre projet de bout en bout : cadrage, points d’étape et arbitrages stratégiques.",
    items: [
      "Un accompagnateur dédié par projet",
      "Sessions planifiées et confirmées dans l’outil",
      "Comptes rendus et notes de session centralisés",
    ],
  },
  {
    icon: GraduationCap,
    title: "Formations interactives",
    description:
      "Des parcours courts et opérationnels pour combler les écarts de compétences au moment où ils comptent.",
    items: [
      "Modules structurés par étape de maturité",
      "Quiz de validation et scores conservés",
      "Ressources pédagogiques accessibles à la demande",
    ],
  },
  {
    icon: Building2,
    title: "Synergies B2B",
    description:
      "Des mises en relation qualifiées avec des entreprises partenaires pour accélérer vos premiers contrats.",
    items: [
      "Annuaire d’entreprises investisseuses",
      "Demandes de mise en relation qualifiées",
      "Suivi des échanges et des décisions",
    ],
  },
];

const MILESTONES = [
  {
    step: "01",
    title: "Candidature & qualification",
    description:
      "Vous déposez votre dossier en ligne : projet, secteur, besoins. L’équipe PathForge examine le potentiel et l’adéquation avec le programme.",
  },
  {
    step: "02",
    title: "Activation & cadrage",
    description:
      "Votre compte est activé, votre fiche projet créée. Un premier jalon est défini avec votre mentor référent.",
  },
  {
    step: "03",
    title: "Exécution accompagnée",
    description:
      "Formations, sessions de mentorat et livrables s’enchaînent dans un cockpit unique, avec une progression mesurable.",
  },
  {
    step: "04",
    title: "Mise en relation & lancement",
    description:
      "Votre projet bascule en phase de lancement et les synergies B2B prennent le relais pour les premiers clients.",
  },
];

const ROLES = [
  {
    icon: Rocket,
    title: "Porteur de projet",
    subtitle: "Incubé",
    description:
      "Déposez votre dossier d’incubation, suivez vos jalons, vos livrables et vos sessions de mentorat.",
    points: ["Dossier KYC en 2 étapes", "Pilotage de projet", "Notifications d’avancement"],
  },
  {
    icon: Compass,
    title: "Accompagnateur",
    subtitle: "Mentor",
    description:
      "Encadrez les projets de votre portefeuille, validez les livrables et planifiez vos rendez-vous.",
    points: ["Portefeuille d’incubés", "Validation des livrables", "Agenda de sessions"],
  },
  {
    icon: Handshake,
    title: "Investisseur",
    subtitle: "Entreprise",
    description:
      "Identifiez les projets alignés à votre stratégie et engagez les mises en relation qualifiées.",
    points: ["Projets en incubation", "Demandes de contact", "Devis et facturation"],
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f4f6fb] font-sans text-[#081e2c]">
      {/* Ambient brand glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[720px] overflow-hidden"
      >
        <div className="pf-drift absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-[#087f71] opacity-15 blur-3xl" />
        <div className="pf-drift absolute -left-28 top-24 h-[360px] w-[360px] rounded-full bg-[#081e2c] opacity-15 blur-3xl" />
        <div className="absolute right-[30%] top-[420px] h-[240px] w-[240px] rounded-full bg-[#c5a059] opacity-15 blur-3xl" />
      </div>

      {/* Sticky navigation */}
      <header className="sticky top-0 z-50 border-b border-[#e7edf3]/80 bg-[#f4f6fb]/85 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-2 px-5 sm:gap-4 sm:px-8">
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
                Incubation &amp; mentorat
              </span>
            </span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-[13px] font-medium text-[#4a5a6d] transition-colors duration-200 hover:bg-white hover:text-[#081e2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-[13px] font-semibold text-[#081e2c] transition-colors duration-200 hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
            >
              Connexion
            </Link>
            <Link
              href="/register"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-[#087f71] px-3.5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
            >
              <span className="hidden sm:inline">Postuler à l’incubation</span>
              <span className="sm:hidden">Postuler</span>
              <ArrowRight
                size={15}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20">
          <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-300">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#e7edf3] bg-white px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#c5a059] shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c5a059]" aria-hidden="true" />
                Incubation · Mentorat · Synergies
              </span>

              <h1 className="mt-6 text-[38px] font-bold leading-[1.04] tracking-[-0.045em] text-[#081e2c] sm:text-[54px] lg:text-[58px]">
                Forgez la trajectoire
                <br className="hidden sm:block" />{" "}
                <span className="text-[#087f71]">qui transforme</span> une idée
                <br className="hidden sm:block" /> en entreprise.
              </h1>

              <p className="mt-6 max-w-[520px] text-[15px] leading-relaxed text-[#758396] sm:text-base">
                PathForge réunit mentors, formations et partenaires industriels dans un cockpit unique.
                Vous avancez par jalons, avec des preuves de progression à chaque étape — pas des
                promesses.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/register"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#081e2c] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#0d2b3d] hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
                >
                  Postuler à l’incubation
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white px-5 py-3.5 text-sm font-semibold text-[#081e2c] shadow-sm transition-all duration-100 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
                >
                  Accéder à mon espace
                  <ArrowUpRight size={15} aria-hidden="true" className="text-[#087f71]" />
                </Link>
              </div>

              <dl className="mt-10 grid max-w-[540px] grid-cols-2 gap-x-6 gap-y-4 border-t border-[#e7edf3] pt-6 sm:grid-cols-4">
                {CAPABILITIES.map((capability) => {
                  const Icon = capability.icon;
                  return (
                    <div key={capability.label} className="flex flex-col gap-1">
                      <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#081e2c]">
                        <Icon size={13} aria-hidden="true" className="text-[#087f71]" />
                        {capability.label}
                      </dt>
                      <dd className="text-[10.5px] leading-snug text-[#758396]">{capability.detail}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            {/* Cockpit preview */}
            <div className="relative animate-in fade-in slide-in-from-bottom-4 duration-300 lg:pl-2">
              <div
                aria-hidden="true"
                className="absolute inset-x-6 top-8 h-full rounded-3xl bg-[#081e2c]/5"
              />
              <div className="relative rounded-2xl border border-[#e7edf3] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-6">
                <div className="flex items-center justify-between border-b border-[#e7edf3] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4f6fb] text-[#087f71]">
                      <Waypoints size={16} aria-hidden="true" />
                    </span>
                    <div className="leading-tight">
                      <p className="text-[12.5px] font-bold text-[#081e2c]">Cockpit incubé</p>
                      <p className="text-[10px] text-[#758396]">Projet · Nova Logistics</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2f1] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#087f71]">
                    <BadgeCheck size={11} aria-hidden="true" />
                    Actif
                  </span>
                </div>

                <div className="pt-5">
                  <div className="flex items-end justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#758396]">
                      Avancement du parcours
                    </p>
                    <p className="text-[13px] font-bold text-[#081e2c]">62 %</p>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#eef2f7]">
                    <div className="h-full w-[62%] rounded-full bg-[#087f71] transition-all duration-500 ease-out" />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#758396]">
                    <span>Jalon 3 sur 5</span>
                    <span className="font-semibold text-[#c5a059]">Prochaine revue : mentorat</span>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  <li className="flex items-center justify-between rounded-xl border border-[#e7edf3] px-3 py-2.5">
                    <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#25364a]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#087f71] text-white">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                      </span>
                      Cadrage stratégique validé
                    </span>
                    <span className="text-[10px] font-semibold text-[#087f71]">Terminé</span>
                  </li>
                  <li className="flex items-center justify-between rounded-xl border border-[#e7edf3] px-3 py-2.5">
                    <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#25364a]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#087f71]/30 bg-[#e6f2f1] text-[#087f71]">
                        <GraduationCap size={11} aria-hidden="true" />
                      </span>
                      Formation — Positionnement marché
                    </span>
                    <span className="text-[10px] font-semibold text-[#758396]">4 / 6 modules</span>
                  </li>
                  <li className="flex items-center justify-between rounded-xl border border-[#e7edf3] px-3 py-2.5">
                    <span className="flex items-center gap-2 text-[11.5px] font-medium text-[#25364a]">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#c5a059]/12 text-[#c5a059]">
                        <CalendarClock size={11} aria-hidden="true" />
                      </span>
                      Livrable — Business plan
                    </span>
                    <span className="rounded-full border border-[#c5a059]/30 bg-[#c5a059]/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#a8813c]">
                      À valider
                    </span>
                  </li>
                </ul>

                <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#e7edf3] pt-4">
                  <div className="rounded-xl bg-[#f4f6fb] px-3 py-2.5">
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#758396]">
                      Mentor référent
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-bold text-[#081e2c]">Session hebdomadaire</p>
                  </div>
                  <div className="rounded-xl bg-[#f4f6fb] px-3 py-2.5">
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#758396]">
                      Livrables
                    </p>
                    <p className="mt-0.5 text-[11.5px] font-bold text-[#081e2c]">2 validés · 1 en revue</p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-[#e7edf3] bg-white px-3.5 py-2.5 shadow-sm sm:flex">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#087f71]/10 text-[#087f71]">
                  <ShieldCheck size={14} aria-hidden="true" />
                </span>
                <span className="text-[10.5px] font-semibold leading-tight text-[#081e2c]">
                  Dossier vérifié
                  <br />
                  <span className="font-medium text-[#758396]">Validation administrative</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Value pillars */}
        <section
          id="piliers"
          className="relative mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#087f71]">
                Trois piliers, un seul cockpit
              </span>
              <h2 className="mt-3 text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-[#081e2c] sm:text-[38px]">
                Tout ce qu’il faut pour passer de l’intention à l’exécution.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#758396]">
              Chaque pilier est instrumenté dans la plateforme : vous savez toujours où vous en êtes,
              ce qui est attendu et qui peut vous aider.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <article
                  key={pillar.title}
                  className="group flex flex-col rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f2f1] text-[#087f71] transition-transform duration-200 group-hover:scale-105">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-[17px] font-bold tracking-[-0.02em] text-[#081e2c]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#758396]">{pillar.description}</p>
                  <ul className="mt-5 space-y-2 border-t border-[#e7edf3] pt-4">
                    {pillar.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[12.5px] text-[#25364a]">
                        <Check
                          size={13}
                          strokeWidth={3}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-[#087f71]"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* Milestones */}
        <section
          id="parcours"
          className="relative mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#c5a059]">
                Le parcours
              </span>
              <h2 className="mt-3 text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-[#081e2c] sm:text-[38px]">
                Quatre jalons, du dossier au lancement.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#758396]">
                Un cadre lisible, des décisions tracées et un accompagnement qui ne dépend pas de la
                mémoire de chacun.
              </p>

              <div className="mt-7 rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#758396]">
                  Ce que vous obtenez
                </p>
                <ul className="mt-4 space-y-2.5">
                  {[
                    "Un dossier de candidature structuré et réutilisable",
                    "Un mentorat individuel avec points d’étape",
                    "Des formations avec progression mesurée",
                    "Un accès aux partenaires entreprises",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[13px] text-[#25364a]">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#087f71] text-white">
                        <Check size={9} strokeWidth={3.5} aria-hidden="true" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <ol className="relative space-y-3 border-l border-[#e7edf3] pl-6 sm:pl-8">
              {MILESTONES.map((milestone) => (
                <li
                  key={milestone.step}
                  className="group relative rounded-2xl border border-[#e7edf3] bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-6"
                >
                  <span className="absolute -left-[38px] top-6 flex h-6 w-6 items-center justify-center rounded-full border border-[#e7edf3] bg-white text-[9.5px] font-bold text-[#c5a059] transition-colors duration-200 group-hover:border-[#c5a059] sm:-left-[46px]">
                    {milestone.step}
                  </span>
                  <h3 className="text-[15px] font-bold tracking-[-0.015em] text-[#081e2c]">
                    {milestone.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#758396]">
                    {milestone.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Roles */}
        <section
          id="roles"
          className="relative mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#087f71]">
              Trois rôles, une plateforme
            </span>
            <h2 className="mt-3 text-[30px] font-bold leading-[1.12] tracking-[-0.035em] text-[#081e2c] sm:text-[38px]">
              Chaque profil dispose de son espace dédié.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#758396]">
              L’accès est déterminé par votre rôle et validé par l’équipe PathForge. Aucune donnée
              n’est partagée hors du périmètre de votre projet.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <article
                  key={role.subtitle}
                  className="group relative overflow-hidden rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#f4f6fb] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#758396]">
                    <Icon size={11} aria-hidden="true" className="text-[#087f71]" />
                    {role.subtitle}
                  </span>
                  <h3 className="mt-4 text-[17px] font-bold tracking-[-0.02em] text-[#081e2c]">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#758396]">{role.description}</p>
                  <ul className="mt-5 space-y-2 border-t border-[#e7edf3] pt-4">
                    {role.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-[12.5px] text-[#25364a]">
                        <Check
                          size={13}
                          strokeWidth={3}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-[#087f71]"
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
          <div className="relative overflow-hidden rounded-[28px] bg-[#081e2c] px-6 py-14 text-center sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -top-24 h-72 w-72 rounded-full bg-[#087f71] opacity-30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -right-10 h-72 w-72 rounded-full bg-[#c5a059] opacity-20 blur-3xl"
            />
            <div className="relative mx-auto max-w-2xl animate-in fade-in slide-in-from-bottom-3 duration-300">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#c5a059]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#c5a059]" aria-hidden="true" />
                Candidatures ouvertes
              </span>
              <h2 className="mt-5 text-[30px] font-bold leading-[1.1] tracking-[-0.04em] text-white sm:text-[40px]">
                Prêt à forger votre trajectoire ?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/65">
                Déposez votre dossier en quelques minutes. L’équipe PathForge étudie chaque candidature
                et revient vers vous avec une décision motivée.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#087f71] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-lg active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081e2c]"
                >
                  Postuler à l’incubation
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white transition-all duration-100 hover:bg-white/10 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  J’ai déjà un compte
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e7edf3] bg-white/60">
        <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#087f71] text-[11px] font-bold text-white">
                  PF
                </span>
                <span className="text-[15px] font-bold tracking-[-0.02em] text-[#081e2c]">PathForge</span>
              </div>
              <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-[#758396]">
                La plateforme d’incubation qui relie porteurs de projets, mentors et entreprises
                partenaires autour d’objectifs mesurables.
              </p>
            </div>

            <nav aria-label="Navigation du pied de page">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#758396]">
                Plateforme
              </p>
              <ul className="mt-3 space-y-2">
                {[
                  { label: "Les piliers du programme", href: "#piliers" },
                  { label: "Le parcours d’incubation", href: "#parcours" },
                  { label: "Les rôles", href: "#roles" },
                ].map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="rounded text-[12.5px] text-[#25364a] transition-colors hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#758396]">Accès</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <Link
                    href="/login"
                    className="rounded text-[12.5px] text-[#25364a] transition-colors hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                  >
                    Connexion
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    className="rounded text-[12.5px] text-[#25364a] transition-colors hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                  >
                    Candidater à l’incubation
                  </Link>
                </li>
                <li>
                  <Link
                    href="/forgot-password"
                    className="rounded text-[12.5px] text-[#25364a] transition-colors hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                  >
                    Mot de passe oublié
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#e7edf3] pt-6 text-[11px] text-[#758396] sm:flex-row sm:items-center">
            <p>© {COPYRIGHT_YEAR} PathForge. Tous droits réservés.</p>
            <p className="inline-flex items-center gap-1.5">
              <ShieldCheck size={12} aria-hidden="true" className="text-[#087f71]" />
              Accès sécurisé · Données cloisonnées par rôle
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
