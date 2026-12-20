"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Search,
  Users,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import AmbientGlow from "@/components/layout/AmbientGlow";
import CommandPalette, { usePaletteHotkey, type PaletteItem } from "@/components/ui/CommandPalette";
import InstallAppButton from "@/components/pwa/InstallAppButton";

type Profile = { id: string; first_name: string | null; last_name: string | null; role: string; status: string | null };
type Project = { id: string; title: string; status: string | null };

const PROJECT_STATUS_LABELS: Record<string, string> = {
  idee: "Idée",
  en_dev: "En développement",
  lance: "Lancé",
};

const sectionNav = [
  { id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard },
  { id: "projets", label: "Projets", icon: FolderKanban },
  { id: "incubes", label: "Incubés", icon: Users },
];

function initials(profile: Profile): string {
  const letters = `${profile.first_name?.[0] || ""}${profile.last_name?.[0] || ""}`.toUpperCase();
  return letters || "IN";
}

function fullName(profile: Profile): string {
  return [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Incubé";
}

export default function EntreprisePage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [deliverableCount, setDeliverableCount] = useState(0);
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  function openPalette() {
    setPaletteOpen(true);
  }
  usePaletteHotkey(openPalette);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) { router.replace("/login"); return; }
      const { data: profile, error: profileError } = await supabase.from("profiles").select("role,status").eq("id", session.user.id).maybeSingle();
      if (profileError || profile?.role !== "entreprise" || profile.status !== "active") { router.replace("/login"); return; }
      const [projectsResult, profilesResult, deliverablesResult] = await Promise.all([
        supabase.from("projects").select("id,title,status"),
        supabase.from("profiles").select("id,first_name,last_name,role,status"),
        supabase.from("deliverables").select("id", { count: "exact", head: true }),
      ]);
      if (!active) return;
      const failed = [projectsResult, profilesResult, deliverablesResult].find((result) => result.error);
      if (failed?.error) setError(failed.error.message);
      else {
        setProjects(projectsResult.data || []);
        setProfiles(profilesResult.data || []);
        setDeliverableCount(deliverablesResult.count || 0);
      }
      setLoaded(true);
    })();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!navOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [navOpen]);

  const incubes = useMemo(() => profiles.filter((item) => item.role === "incube"), [profiles]);

  function scrollToSection(id: string) {
    setNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const paletteItems: PaletteItem[] = [
    ...sectionNav.map((item) => ({
      id: item.id,
      label: item.label,
      description: "Aller à cette section",
      icon: item.icon,
      onAction: () => scrollToSection(item.id),
      keywords: item.label,
    })),
    {
      id: "logout",
      label: "Se déconnecter",
      description: "Quitter l’espace entreprise",
      icon: LogOut,
      onAction: () => {
        void supabase.auth.signOut().then(() => router.replace("/login"));
      },
      keywords: "déconnexion quitter logout",
    },
  ];

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (!loaded) {
    return (
      <main className="pf-canvas flex min-h-dvh items-center justify-center p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-[#e7edf3] bg-white/90 px-5 py-4 text-sm font-semibold text-[#5f7082] shadow-sm backdrop-blur">
          <Loader2 size={18} className="animate-spin text-[#087f71]" aria-hidden="true" />
          Chargement de l’espace entreprise…
        </div>
      </main>
    );
  }

  const kpis = [
    { label: "Projets suivis", value: projects.length, caption: "Portefeuille incubé", icon: FolderKanban, tone: "bg-[#f4f6fb] text-[#081e2c]" },
    { label: "Incubés", value: incubes.length, caption: "Startups accompagnées", icon: Users, tone: "bg-[#e6f2f1] text-[#087f71]" },
    { label: "Livrables", value: deliverableCount, caption: "Documents déposés", icon: FileText, tone: "bg-orange-50 text-[#a8813c]" },
  ];

  const navContent = (
    <>
      <div className="flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#081e2c] text-[#3fd0b8] shadow-lg shadow-[#081e2c]/20">
          <Building2 size={20} aria-hidden="true" />
        </div>
        <div className="flex flex-col">
          <span className="text-lg font-bold leading-none tracking-tight text-[#081e2c]">PathForge</span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#758396]">Espace entreprise</span>
        </div>
      </div>

      <div className="mt-5 px-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c5a059]/25 bg-[#c5a059]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#a8813c]">
          <span className="pf-live-dot h-1.5 w-1.5 rounded-full bg-[#c5a059]" aria-hidden="true" />
          Écosystème B2B
        </span>
      </div>

      <nav className="mt-5 flex-1 space-y-1 px-2" aria-label="Navigation entreprise">
        {sectionNav.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`group flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 active:scale-[0.98] ${
                index === 0
                  ? "bg-[#081e2c] text-white shadow-lg shadow-[#081e2c]/20"
                  : "text-[#3c4c60] hover:bg-[#f4f6fb] hover:text-[#081e2c]"
              }`}
            >
              <Icon
                size={18}
                aria-hidden="true"
                className={`transition-transform duration-200 group-hover:scale-110 ${index === 0 ? "text-[#3fd0b8]" : "text-[#758396]"}`}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#e7edf3] p-4">
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={signingOut}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-semibold text-[#758396] transition-all duration-150 hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-[0.98] disabled:opacity-60"
        >
          {signingOut ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <LogOut size={15} aria-hidden="true" />}
          Déconnexion
        </button>
      </div>
    </>
  );

  return (
    <div className="pf-canvas relative min-h-dvh overflow-x-hidden font-sans">
      <AmbientGlow />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#e7edf3] bg-white/90 px-4 py-6 backdrop-blur-xl lg:flex">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {navOpen ? (
          <motion.button
            key="pf-ent-backdrop"
            type="button"
            aria-label="Fermer la navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setNavOpen(false)}
            className="fixed inset-0 z-40 h-full w-full cursor-default bg-[#081e2c]/50 backdrop-blur-md lg:hidden"
          />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {navOpen ? (
          <motion.aside
            key="pf-ent-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation mobile"
            initial={{ x: "-105%" }}
            animate={{ x: 0 }}
            exit={{ x: "-105%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,86vw)] flex-col bg-white px-4 py-6 shadow-[0_0_80px_rgba(8,30,44,0.35)] lg:hidden"
          >
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              aria-label="Fermer le menu"
              className="absolute right-4 top-5 flex h-11 w-11 items-center justify-center rounded-xl border border-[#e7edf3] bg-white text-[#758396] transition-colors hover:bg-[#f4f6fb] active:scale-95"
            >
              <X size={18} aria-hidden="true" />
            </button>
            {navContent}
          </motion.aside>
        ) : null}
      </AnimatePresence>

      <div className="relative z-10 flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[#e7edf3] bg-white/75 px-4 backdrop-blur-xl sm:px-6 md:h-20">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e7edf3] bg-white text-[#081e2c] shadow-sm transition-all duration-150 hover:border-[#087f71]/40 hover:bg-[#f4f6fb] active:scale-95 lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <span className="hidden text-[#758396] sm:inline">PathForge</span>
              <span className="hidden text-[#e7edf3] sm:inline">/</span>
              <span className="truncate text-[#081e2c]">Entreprise</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Rechercher (Ctrl+K)"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95 sm:hidden"
            >
              <Search size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openPalette}
              className="hidden h-10 w-52 items-center gap-2 rounded-xl border border-[#e7edf3] bg-[#f4f6fb] px-3 text-xs font-medium text-[#758396] transition-all duration-200 hover:border-[#087f71]/40 hover:bg-white sm:flex"
            >
              <Search size={15} aria-hidden="true" />
              <span className="flex-1 text-left">Rechercher…</span>
              <kbd className="rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#758396]">Ctrl K</kbd>
            </button>
            <InstallAppButton />
            <span className="hidden rounded-full border border-[#dfe9e8] bg-[#f0f8f6] px-2.5 py-1 text-[9px] font-extrabold tracking-[0.08em] text-[#087f71] md:inline-flex">
              ESPACE ENTREPRISE
            </span>
          </div>
        </header>

        <main className="pf-scroll relative flex-1 overflow-y-auto p-4 pb-14 sm:p-6 lg:p-8">
          <div className="pf-stagger mx-auto w-full max-w-7xl space-y-7">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#087f71]">
                <span className="pf-live-dot h-1.5 w-1.5 rounded-full bg-[#087f71]" aria-hidden="true" />
                Écosystème actif
              </div>
              <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-[#081e2c] sm:text-4xl">
                Suivi de l’écosystème
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#758396]">
                Vue consolidée des projets incubés, des équipes et des livrables PathForge.
              </p>
            </div>

            {error ? (
              <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </div>
            ) : null}

            <section id="overview" className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <article key={kpi.label} className="pf-card flex items-center justify-between rounded-2xl border border-[#e7edf3] bg-white p-5 shadow-sm sm:p-6">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#758396]">{kpi.label}</p>
                      <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#081e2c]">{kpi.value}</p>
                      <p className="mt-1 text-xs font-semibold text-[#087f71]">{kpi.caption}</p>
                    </div>
                    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${kpi.tone}`}>
                      <Icon size={22} aria-hidden="true" />
                    </span>
                  </article>
                );
              })}
            </section>

            <section id="projets" className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#e7edf3] bg-white/95 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-[#e7edf3] px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-[#081e2c]">Projets</h2>
                  <p className="mt-0.5 text-xs font-medium text-[#758396]">Portefeuille des startups en incubation.</p>
                </div>
                <span className="rounded-full bg-[#f4f6fb] px-3 py-1 text-[11px] font-bold text-[#5f7082]">
                  {projects.length} projet{projects.length === 1 ? "" : "s"}
                </span>
              </div>
              {projects.length ? (
                <ul className="divide-y divide-[#e7edf3]">
                  {projects.map((project) => (
                    <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#f4f6fb]/60 sm:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4f6fb] text-[#087f71]">
                          <FolderKanban size={18} aria-hidden="true" />
                        </span>
                        <p className="truncate text-sm font-bold text-[#081e2c]">{project.title}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#087f71]/20 bg-[#e6f2f1] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#087f71]">
                        {PROJECT_STATUS_LABELS[project.status ?? ""] ?? project.status ?? "Actif"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-6 py-10 text-center text-sm text-[#758396]">Aucun projet enregistré.</p>
              )}
            </section>

            <section id="incubes" className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#e7edf3] bg-white/95 shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-[#e7edf3] px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-[#081e2c]">Incubés</h2>
                  <p className="mt-0.5 text-xs font-medium text-[#758396]">Équipes fondatrices accompagnées par PathForge.</p>
                </div>
                <span className="rounded-full bg-[#f4f6fb] px-3 py-1 text-[11px] font-bold text-[#5f7082]">
                  {incubes.length} incubé{incubes.length === 1 ? "" : "s"}
                </span>
              </div>
              {incubes.length ? (
                <ul className="divide-y divide-[#e7edf3]">
                  {incubes.map((profile) => (
                    <li key={profile.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#f4f6fb]/60 sm:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#081e2c] text-xs font-bold text-white">
                          {initials(profile)}
                        </span>
                        <p className="truncate text-sm font-bold text-[#081e2c]">{fullName(profile)}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          profile.status === "active"
                            ? "bg-[#e6f2f1] text-[#087f71]"
                            : "bg-orange-50 text-[#a8813c]"
                        }`}
                      >
                        {profile.status === "active" ? "Actif" : profile.status || "En attente"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-6 py-10 text-center text-sm text-[#758396]">Aucun incubé enregistré.</p>
              )}
            </section>
          </div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={paletteItems}
        placeholder="Rechercher une section, une action…"
      />
    </div>
  );
}
