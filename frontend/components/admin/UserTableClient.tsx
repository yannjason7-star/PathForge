"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Fingerprint,
  FolderKanban,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: string;
  status: string | null;
  created_at: string | null;
  expertise: string | null;
  years_experience: string | null;
  company_name: string | null;
  position: string | null;
  bio: string | null;
};

type ProjectDossier = {
  id: string;
  title: string;
  description: string | null;
  sector: string | null;
  needs: string | null;
  status: string | null;
  incube_id: string | null;
  mentor_id: string | null;
  created_at: string | null;
};

type StatusFilter = "all" | "pending" | "active" | "rejected";

const DATE_FORMATTER = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});

const PROJECT_STATUS_LABELS: Record<string, string> = {
  idee: "Idée",
  en_dev: "En développement",
  lance: "Lancé",
};

const ROLE_LABELS: Record<string, string> = {
  incube: "Incubé",
  mentor: "Mentor",
  entreprise: "Entreprise",
  admin: "Admin",
};

const ROLE_BADGES: Record<string, string> = {
  incube: "border-[#087f71]/20 bg-[#e6f2f1] text-[#087f71]",
  mentor: "border-[#081e2c]/15 bg-[#f4f6fb] text-[#081e2c]",
  entreprise: "border-[#c5a059]/30 bg-[#c5a059]/10 text-[#a8813c]",
  admin: "border-[#081e2c]/20 bg-[#081e2c] text-white",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : DATE_FORMATTER.format(date);
}

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : DATE_TIME_FORMATTER.format(date);
}

export default function UserTableClient({
  initialProfiles,
  initialProjects,
}: {
  initialProfiles: Profile[];
  initialProjects: ProjectDossier[];
}) {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [projects] = useState<ProjectDossier[]>(initialProjects);

  // The KYC queue is the only actionable segment: land on it by default.
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [roleFilter, setRoleFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal KYC
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [rejectMotif, setRejectMotif] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState("");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  const projectsByIncube = useMemo(() => {
    const map = new Map<string, ProjectDossier>();
    projects.forEach((project) => {
      if (project.incube_id) map.set(project.incube_id, project);
    });
    return map;
  }, [projects]);

  const selectedProject =
    selectedProfile && selectedProfile.role === "incube"
      ? projectsByIncube.get(selectedProfile.id) ?? null
      : null;


  // 1. Calcul des statistiques d'en-tête
  const stats = useMemo(() => {
    return {
      total: profiles.length,
      pending: profiles.filter(p => p.status === 'pending').length,
      incubes: profiles.filter(p => p.role === 'incube' && p.status === 'active').length,
      mentors: profiles.filter(p => p.role === 'mentor' && p.status === 'active').length,
    };
  }, [profiles]);

  // 2. Filtrage multi-critères
  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const fullName = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
      const email = (p.email || '').toLowerCase();
      const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || email.includes(searchTerm.toLowerCase());
      const matchesRole = roleFilter === "all" || p.role === roleFilter;
      const matchesStatus = statusFilter === "all" || p.status === statusFilter;
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [profiles, searchTerm, roleFilter, statusFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredProfiles.length / itemsPerPage) || 1;
  const paginatedProfiles = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredProfiles.slice(start, start + itemsPerPage);
  }, [filteredProfiles, currentPage]);

  // 3. Décision administrative (activation / rejet) + notification best-effort
  async function handleUpdateStatus(
    profile: Profile,
    newStatus: "active" | "rejected",
    motif?: string,
  ) {
    if (isProcessing) return;
    setIsProcessing(true);
    setActionError("");
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ status: newStatus })
        .eq("id", profile.id);

      if (error) throw error;

      try {
        const isActivation = newStatus === "active";
        const cleanMotif = motif?.trim();
        await supabase.from("notifications").insert({
          user_id: profile.id,
          kind: isActivation ? "account_activated" : "account_rejected",
          title: isActivation ? "Compte activé" : "Dossier non retenu",
          body: isActivation
            ? "Votre dossier a été validé par l’équipe PathForge. Votre espace est désormais accessible."
            : cleanMotif
              ? `Votre dossier d’incubation n’a pas été retenu. Motif : ${cleanMotif}`
              : "Votre dossier d’incubation n’a pas été retenu par l’équipe PathForge.",
          entity_id: null,
        });
      } catch {
        // Notifications are best-effort: the decision is already persisted.
      }

      // Mise à jour optimiste locale
      setProfiles((previous) =>
        previous.map((item) =>
          item.id === profile.id ? { ...item, status: newStatus } : item,
        ),
      );
      setSelectedProfile((previous) =>
        previous && previous.id === profile.id ? { ...previous, status: newStatus } : previous,
      );
      setRejectMotif("");
      router.refresh();
    } catch (error: unknown) {
      setActionError(
        error instanceof Error
          ? `Action impossible : ${error.message}`
          : "Action impossible. Vérifiez vos droits puis réessayez.",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  function openProfile(profile: Profile) {
    setActionError("");
    setRejectMotif("");
    setSelectedProfile(profile);
  }

  function closeProfile() {
    if (isProcessing) return;
    setActionError("");
    setRejectMotif("");
    setSelectedProfile(null);
  }

  return (
    <div className="space-y-6">

      {/* 1. Métriques rapides de gestion */}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <div className="pf-card flex items-center justify-between rounded-2xl border border-[#e7edf3] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold text-[#758396] uppercase tracking-wider">Total Comptes</p>
            <p className="text-2xl font-bold text-[#081e2c] mt-1">{stats.total}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#f4f6fb] text-[#081e2c] flex items-center justify-center">
            <Users size={20} />
          </div>
        </div>

        <div className="pf-card flex items-center justify-between rounded-2xl border border-[#e7edf3] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold text-[#758396] uppercase tracking-wider">Comptes KYC en attente</p>
            <p className="text-2xl font-bold text-[#a8813c] mt-1">{stats.pending}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#c5a059]/12 text-[#a8813c] flex items-center justify-center">
            <Clock size={20} />
          </div>
        </div>

        <div className="pf-card flex items-center justify-between rounded-2xl border border-[#e7edf3] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold text-[#758396] uppercase tracking-wider">Incubés Actifs</p>
            <p className="text-2xl font-bold text-[#087f71] mt-1">{stats.incubes}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#e6f2f1] text-[#087f71] flex items-center justify-center">
            <UserCheck size={20} />
          </div>
        </div>

        <div className="pf-card flex items-center justify-between rounded-2xl border border-[#e7edf3] bg-white p-4 shadow-sm sm:p-5">
          <div>
            <p className="text-xs font-bold text-[#758396] uppercase tracking-wider">Mentors Actifs</p>
            <p className="text-2xl font-bold text-[#081e2c] mt-1">{stats.mentors}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#f4f6fb] text-[#081e2c] flex items-center justify-center">
            <ShieldCheck size={20} />
          </div>
        </div>
      </div>

      {/* 1b. File d'attente KYC */}
      {stats.pending > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#c5a059]/30 bg-[#fdf7ee] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#c5a059]/15 text-[#a8813c]">
              <FolderKanban size={17} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13px] font-bold text-[#081e2c]">
                {stats.pending} dossier{stats.pending > 1 ? "s" : ""} en attente de décision
              </p>
              <p className="text-[11.5px] leading-relaxed text-[#8a6a35]">
                Inspectez le dossier de candidature avant d’activer ou de rejeter le compte.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStatusFilter("pending");
              setCurrentPage(1);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#081e2c] px-3.5 py-2 text-[12px] font-semibold text-white transition-all duration-100 hover:bg-[#0d2b3d] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 disabled:opacity-60"
          >
            Examiner la file KYC
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 2. Barre d'outils (Recherche & Filtres) */}
      <div className="bg-white p-5 rounded-2xl border border-[#e7edf3] shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          
          {/* Recherche */}
          <div className="flex items-center px-4 py-2.5 bg-[#f4f6fb] rounded-xl border border-[#e7edf3] max-w-md w-full focus-within:border-[#087f71] focus-within:bg-white transition-all">
            <Search size={18} className="text-[#758396] mr-2.5" />
            <input 
              type="text"
              placeholder="Rechercher par nom, prénom ou email..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="bg-transparent border-none outline-none text-sm w-full text-[#081e2c] placeholder:text-[#758396]"
            />
          </div>

          {/* Filtres par Rôle */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: "all", label: "Tous" },
              { id: "incube", label: "Incubés" },
              { id: "mentor", label: "Mentors" },
              { id: "entreprise", label: "Entreprises" },
              { id: "admin", label: "Admins" },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => { setRoleFilter(r.id); setCurrentPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all whitespace-nowrap ${
                  roleFilter === r.id
                    ? "bg-[#081e2c] text-white shadow-sm"
                    : "bg-[#f4f6fb] text-[#758396] hover:bg-[#e7edf3] hover:text-[#081e2c]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

        </div>

        {/* Filtres par Statut */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#e7edf3] pt-2 text-xs">
          <span className="text-[#758396] font-bold uppercase tracking-wider text-[10px]">Statut :</span>
          {([
            { id: "all", label: "Tous" },
            { id: "pending", label: "En attente (KYC)" },
            { id: "active", label: "Actifs" },
            { id: "rejected", label: "Rejetés" },
          ] as const).map((s) => (
            <button
              key={s.id}
              onClick={() => { setStatusFilter(s.id); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                statusFilter === s.id
                  ? "bg-[#087f71] text-white"
                  : "text-[#758396] hover:bg-[#f4f6fb] hover:text-[#081e2c]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Table des Utilisateurs (cartes sur mobile, tableau scrollable sur desktop) */}
      <div className="overflow-hidden rounded-2xl border border-[#e7edf3] bg-white shadow-sm">
        {/* Vue mobile : cartes empilées */}
        <div className="divide-y divide-[#e7edf3] md:hidden">
          {paginatedProfiles.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#758396]">
              Aucun utilisateur ne correspond à ces critères.
            </p>
          ) : (
            paginatedProfiles.map((p) => {
              const initiales = `${p.first_name?.[0] || 'U'}${p.last_name?.[0] || ''}`.toUpperCase();
              const isPending = p.status === 'pending';
              const isActive = p.status === 'active';
              const isRejected = p.status === 'rejected';
              const dossier = projectsByIncube.get(p.id) ?? null;

              return (
                <article key={p.id} className={`space-y-3 p-4 ${isPending ? "bg-[#fdf7ee]/60" : ""}`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${isPending ? "bg-[#c5a059]" : "bg-[#081e2c]"}`}>
                      {initiales}
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-bold text-[#081e2c]">
                        {p.first_name} {p.last_name}
                        {isPending ? (
                          <span className="inline-flex items-center rounded-full bg-[#c5a059]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#a8813c]">
                            À examiner
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-[#758396]">{p.email}</p>
                      {dossier ? <p className="truncate text-[11px] text-[#a6b2c1]">{dossier.title}</p> : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      ROLE_BADGES[p.role] ?? "border-[#e7edf3] bg-[#f4f6fb] text-[#758396]"
                    }`}>
                      {ROLE_LABELS[p.role] ?? p.role}
                    </span>
                    {isPending ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c5a059]/15 px-2.5 py-1 text-[11px] font-bold text-[#a8813c]">
                        <Clock size={12} aria-hidden="true" /> En attente
                      </span>
                    ) : isActive ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f2f1] px-2.5 py-1 text-[11px] font-bold text-[#087f71]">
                        <CheckCircle2 size={12} aria-hidden="true" /> Actif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdf1ee] px-2.5 py-1 text-[11px] font-bold text-[#9c4436]">
                        <XCircle size={12} aria-hidden="true" /> {isRejected ? "Rejeté" : "Inactif"}
                      </span>
                    )}
                    <span className="text-[11px] font-medium text-[#758396]">{formatDate(p.created_at)}</span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openProfile(p)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e7edf3] bg-white px-3 text-xs font-bold text-[#081e2c] active:scale-[0.97]"
                    >
                      <Eye size={15} aria-hidden="true" /> Dossier
                    </button>
                    {isPending && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateStatus(p, "active")}
                        disabled={isProcessing}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#087f71] px-3 text-xs font-bold text-white shadow-sm active:scale-[0.97] disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" /> Activer
                      </button>
                    )}
                    {isActive && p.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => openProfile(p)}
                        disabled={isProcessing}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e7edf3] px-3 text-xs font-bold text-[#9c4436] active:scale-[0.97] disabled:opacity-50"
                      >
                        <Ban size={14} aria-hidden="true" /> Suspendre
                      </button>
                    )}
                    {isRejected && (
                      <button
                        type="button"
                        onClick={() => void handleUpdateStatus(p, "active")}
                        disabled={isProcessing}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#087f71]/30 px-3 text-xs font-bold text-[#087f71] active:scale-[0.97] disabled:opacity-50"
                      >
                        <RotateCcw size={14} aria-hidden="true" /> Réactiver
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Vue desktop : tableau scrollable horizontalement */}
        <div className="pf-scroll hidden overflow-x-auto md:block">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-[#e7edf3] bg-[#f4f6fb] text-[10px] font-bold uppercase tracking-wider text-[#758396]">
              <tr>
                <th className="whitespace-nowrap px-6 py-4">Utilisateur</th>
                <th className="whitespace-nowrap px-6 py-4">Rôle</th>
                <th className="whitespace-nowrap px-6 py-4">Statut</th>
                <th className="whitespace-nowrap px-6 py-4">Date Inscription</th>
                <th className="whitespace-nowrap px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e7edf3]">
              {paginatedProfiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-[#758396]">
                    Aucun utilisateur ne correspond à ces critères.
                  </td>
                </tr>
              ) : (
                paginatedProfiles.map((p) => {
                  const initiales = `${p.first_name?.[0] || 'U'}${p.last_name?.[0] || ''}`.toUpperCase();
                  const isPending = p.status === 'pending';
                  const isActive = p.status === 'active';
                  const isRejected = p.status === 'rejected';
                  const dossier = projectsByIncube.get(p.id) ?? null;

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors ${
                        isPending ? "bg-[#fdf7ee]/60 hover:bg-[#fdf7ee]" : "hover:bg-[#f4f6fb]/60"
                      }`}
                    >
                      {/* Utilisateur */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-xs flex-shrink-0 ${isPending ? "bg-[#c5a059]" : "bg-[#081e2c]"}`}>
                            {initiales}
                          </div>
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 font-bold text-[#081e2c] truncate">
                              {p.first_name} {p.last_name}
                              {isPending ? (
                                <span className="inline-flex items-center rounded-full bg-[#c5a059]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#a8813c]">
                                  À examiner
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-[#758396] truncate">
                              {p.email}
                              {dossier ? <span className="text-[#a6b2c1]"> · {dossier.title}</span> : null}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Rôle */}
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                          ROLE_BADGES[p.role] ?? "border-[#e7edf3] bg-[#f4f6fb] text-[#758396]"
                        }`}>
                          {ROLE_LABELS[p.role] ?? p.role}
                        </span>
                      </td>

                      {/* Statut */}
                      <td className="px-6 py-4">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#c5a059]/15 text-[#a8813c]">
                            <Clock size={12} aria-hidden="true" /> En attente
                          </span>
                        ) : isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#e6f2f1] text-[#087f71]">
                            <CheckCircle2 size={12} aria-hidden="true" /> Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#fdf1ee] text-[#9c4436]">
                            <XCircle size={12} aria-hidden="true" /> {isRejected ? "Rejeté" : "Inactif"}
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-xs font-medium text-[#758396]">
                        {formatDate(p.created_at)}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openProfile(p)}
                            title="Inspecter le dossier"
                            aria-label="Inspecter le dossier"
                            className="p-2 text-[#758396] hover:text-[#081e2c] hover:bg-white rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                          >
                            <Eye size={18} aria-hidden="true" />
                          </button>

                          {isPending && (
                            <button
                              type="button"
                              onClick={() => void handleUpdateStatus(p, "active")}
                              disabled={isProcessing}
                              title="Activer immédiatement"
                              className="px-3 py-1.5 bg-[#087f71] hover:bg-[#066459] text-white text-xs font-bold rounded-lg transition-all duration-100 active:scale-[0.98] flex items-center gap-1 shadow-sm disabled:opacity-50"
                            >
                              <CheckCircle2 size={14} aria-hidden="true" /> Activer
                            </button>
                          )}

                          {isActive && p.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => openProfile(p)}
                              disabled={isProcessing}
                              title="Suspendre ce compte"
                              aria-label="Suspendre ce compte"
                              className="p-2 text-[#9c4436] hover:bg-[#fdf1ee] rounded-lg transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                            >
                              <Ban size={17} aria-hidden="true" />
                            </button>
                          )}

                          {isRejected && (
                            <button
                              type="button"
                              onClick={() => void handleUpdateStatus(p, "active")}
                              disabled={isProcessing}
                              title="Réactiver ce compte"
                              aria-label="Réactiver ce compte"
                              className="p-2 text-[#087f71] hover:bg-[#e6f2f1] rounded-lg transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                            >
                              <RotateCcw size={17} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-[#e7edf3] p-4 text-xs font-medium text-[#758396] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Affichage de <span className="text-[#081e2c] font-bold">{paginatedProfiles.length}</span> sur <span className="text-[#081e2c] font-bold">{filteredProfiles.length}</span> utilisateur(s)
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
              className="p-1.5 border border-[#e7edf3] rounded-lg hover:bg-[#f4f6fb] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-bold text-[#081e2c]">Page {currentPage} sur {totalPages}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="p-1.5 border border-[#e7edf3] rounded-lg hover:bg-[#f4f6fb] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 4. MODAL / FICHE DÉTAILLÉE KYC */}
      {selectedProfile && (
        <div className="fixed inset-0 bg-[#081e2c]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kyc-dossier-title"
            className="pf-scroll bg-white rounded-2xl max-h-[92vh] w-full max-w-2xl shadow-2xl border border-[#e7edf3] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
          >
            
            {/* Header Modal */}
            <div className="sticky top-0 z-10 p-6 border-b border-[#e7edf3] flex items-center justify-between gap-4 bg-white/95 backdrop-blur">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center font-bold text-sm ${selectedProfile.status === 'pending' ? 'bg-[#c5a059]' : 'bg-[#081e2c]'}`}>
                  {`${selectedProfile.first_name?.[0] || 'U'}${selectedProfile.last_name?.[0] || ''}`.toUpperCase()}
                </div>
                <div>
                  <h3 id="kyc-dossier-title" className="text-lg font-bold text-[#081e2c]">
                    {selectedProfile.first_name} {selectedProfile.last_name}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className={`px-2 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wider ${ROLE_BADGES[selectedProfile.role] ?? 'border-[#e7edf3] bg-[#f4f6fb] text-[#758396]'}`}>
                      {ROLE_LABELS[selectedProfile.role] ?? selectedProfile.role}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#f4f6fb] text-[#758396] text-[9.5px] font-bold uppercase tracking-wider">
                      {selectedProfile.status === 'pending' ? 'En attente' : selectedProfile.status === 'active' ? 'Actif' : selectedProfile.status === 'rejected' ? 'Rejeté' : 'Inactif'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProfile}
                aria-label="Fermer le dossier"
                className="text-[#758396] hover:text-[#081e2c] p-1.5 rounded-lg hover:bg-[#f4f6fb] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            {/* Corps Modal */}
            <div className="p-6 space-y-5">
              
              {actionError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#e7edf3] bg-[#fdf1ee] p-3.5 text-[12px] leading-relaxed text-[#9c4436]"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{actionError}</span>
                </div>
              ) : null}

              {/* Alerte Statut */}
              {selectedProfile.status === 'pending' ? (
                <div className="p-4 bg-[#fdf7ee] border border-[#c5a059]/30 rounded-xl flex items-start gap-3">
                  <Clock size={18} className="text-[#a8813c] flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-[13px] font-bold text-[#081e2c]">Dossier en attente de décision</p>
                    <p className="text-[11.5px] leading-relaxed text-[#8a6a35] mt-0.5">
                      L’utilisateur est bloqué sur l’écran « compte en cours d’analyse ». L’activation déverrouille immédiatement son cockpit.
                    </p>
                  </div>
                </div>
              ) : selectedProfile.status === 'active' ? (
                <div className="p-4 bg-[#f2f9f8] border border-[#087f71]/20 rounded-xl flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-[#087f71] flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-[13px] font-bold text-[#081e2c]">Compte actif et vérifié</p>
                    <p className="text-[11.5px] leading-relaxed text-[#536579] mt-0.5">
                      L’utilisateur accède normalement à son espace. Une suspension révoque son accès immédiatement.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-[#fdf1ee] border border-[#e7edf3] rounded-xl flex items-start gap-3">
                  <Ban size={18} className="text-[#9c4436] flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-[13px] font-bold text-[#081e2c]">Compte rejeté ou inactif</p>
                    <p className="text-[11.5px] leading-relaxed text-[#9c4436] mt-0.5">
                      L’accès de cet utilisateur est révoqué. Vous pouvez réactiver le compte si le dossier est finalement retenu.
                    </p>
                  </div>
                </div>
              )}

              {/* Dossier de candidature */}
              <section className="rounded-xl border border-[#e7edf3] bg-white p-4">
                <h3 className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#758396]">
                  <FolderKanban size={13} className="text-[#087f71]" aria-hidden="true" />
                  Dossier de candidature
                </h3>

                {selectedProfile.role === 'incube' ? (
                  selectedProject ? (
                    <div className="mt-3 space-y-3.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#c5a059]/12 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#a8813c]">
                          <Target size={11} aria-hidden="true" />
                          {selectedProject.sector || "Secteur non renseigné"}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f6fb] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#758396]">
                          {PROJECT_STATUS_LABELS[selectedProject.status ?? ""] ?? selectedProject.status ?? "—"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-[#758396]">
                          <Calendar size={11} aria-hidden="true" />
                          Déposé le {formatDate(selectedProject.created_at)}
                        </span>
                      </div>

                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#758396]">Projet</p>
                        <p className="mt-0.5 text-[15px] font-bold text-[#081e2c]">{selectedProject.title}</p>
                      </div>

                      <DossierField
                        label="Pitch du projet"
                        value={selectedProject.description}
                        empty="Aucun pitch n’a été transmis."
                      />
                      <DossierField
                        label="Besoins principaux"
                        value={selectedProject.needs}
                        empty="Aucun besoin n’a été précisé."
                      />
                    </div>
                  ) : (
                    <p className="mt-3 rounded-lg bg-[#f8fafc] p-3 text-[11.5px] text-[#758396]">
                      Aucun projet n’est associé à ce compte incubé.
                    </p>
                  )
                ) : (
                  <div className="mt-3 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f6fb] px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#081e2c]">
                        <Building2 size={11} aria-hidden="true" />
                        {selectedProfile.role === 'mentor' ? 'Mentor' : 'Entreprise'}
                      </span>
                      {selectedProfile.expertise ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#c5a059]/12 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-[#a8813c]">
                          {selectedProfile.expertise}
                        </span>
                      ) : null}
                    </div>

                    {selectedProfile.role === 'entreprise' ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <DossierField label="Entreprise" value={selectedProfile.company_name} empty="Non renseigné" />
                        <DossierField label="Fonction" value={selectedProfile.position} empty="Non renseigné" />
                      </div>
                    ) : (
                      <DossierField
                        label="Expérience"
                        value={selectedProfile.years_experience}
                        empty="Non renseignée"
                      />
                    )}

                    <DossierField
                      label={selectedProfile.role === 'mentor' ? "Présentation" : "Objectifs de partenariat"}
                      value={selectedProfile.bio}
                      empty="Aucune présentation transmise."
                    />
                  </div>
                )}
              </section>

              {/* Détails techniques */}
              <div className="bg-[#f4f6fb] rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#e7edf3]">
                  <span className="text-[#758396] flex items-center gap-1.5 font-medium">
                    <Mail size={14} aria-hidden="true" /> Adresse Email
                  </span>
                  <span className="font-bold text-[#081e2c] truncate max-w-[230px]">{selectedProfile.email ?? "—"}</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1 border-b border-[#e7edf3]">
                  <span className="text-[#758396] flex items-center gap-1.5 font-medium">
                    <Calendar size={14} aria-hidden="true" /> Date d’inscription
                  </span>
                  <span className="font-bold text-[#081e2c]">{formatDateTime(selectedProfile.created_at)}</span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <span className="text-[#758396] flex items-center gap-1.5 font-medium">
                    <Fingerprint size={14} aria-hidden="true" /> Identifiant UUID
                  </span>
                  <span className="font-mono text-[10px] text-[#758396] truncate max-w-[230px]">
                    {selectedProfile.id}
                  </span>
                </div>
              </div>

              {selectedProfile.status !== 'rejected' && selectedProfile.role !== 'admin' ? (
                <div>
                  <label htmlFor="kyc-reject-motif" className="block text-xs font-semibold text-[#25364a]">
                    Motif du rejet (optionnel)
                  </label>
                  <textarea
                    id="kyc-reject-motif"
                    value={rejectMotif}
                    onChange={(event) => setRejectMotif(event.target.value)}
                    maxLength={300}
                    rows={2}
                    disabled={isProcessing}
                    placeholder="Ce motif est transmis au candidat dans sa notification."
                    className="mt-1.5 w-full resize-y rounded-xl border border-[#dfe6ed] bg-white px-3.5 py-2.5 text-[12.5px] text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:border-[#087f71] focus:ring-2 focus:ring-[#087f71]/15 disabled:bg-[#f8fafc]"
                  />
                </div>
              ) : null}

            </div>

            {/* Footer Modal : Actions */}
            <div className="sticky bottom-0 z-10 flex flex-col-reverse gap-2 border-t border-[#e7edf3] bg-white/95 p-5 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={closeProfile}
                disabled={isProcessing}
                className="inline-flex items-center justify-center rounded-xl border border-[#e7edf3] px-4 py-2.5 text-xs font-bold text-[#081e2c] transition-colors hover:bg-[#f4f6fb] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
              >
                Fermer
              </button>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {selectedProfile.status !== 'rejected' && selectedProfile.role !== 'admin' ? (
                  <button
                    type="button"
                    onClick={() => void handleUpdateStatus(selectedProfile, 'rejected', rejectMotif)}
                    disabled={isProcessing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c5a059]/40 bg-white px-4 py-2.5 text-xs font-bold text-[#9c4436] transition-all duration-100 hover:bg-[#fdf1ee] active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                  >
                    {isProcessing ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Ban size={14} aria-hidden="true" />
                    )}
                    Rejeter le dossier
                  </button>
                ) : null}

                {selectedProfile.status !== 'active' ? (
                  <button
                    type="button"
                    onClick={() => void handleUpdateStatus(selectedProfile, 'active')}
                    disabled={isProcessing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#087f71] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                  >
                    {isProcessing ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={15} aria-hidden="true" />
                    )}
                    Activer le compte
                  </button>
                ) : null}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function DossierField({
  label,
  value,
  empty,
}: {
  label: string;
  value: string | null;
  empty: string;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#758396]">{label}</p>
      <p
        className={`mt-0.5 text-[12.5px] leading-relaxed ${
          value?.trim() ? "text-[#25364a]" : "text-[#a6b2c1]"
        }`}
      >
        {value?.trim() ? value : empty}
      </p>
    </div>
  );
}