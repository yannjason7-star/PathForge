"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Loader2,
  Mail,
  Rocket,
  ShieldCheck,
  Target,
} from "lucide-react";
import PasswordField from "@/components/auth/PasswordField";
import { createClient } from "@/lib/supabase/client";
import { resolvePostAuthDestination } from "@/lib/auth/routing";
import {
  getPasswordErrors,
  isStrongPassword,
  isValidEmail,
  normalizeEmail,
  sanitizeMultilineText,
  sanitizeText,
} from "@/lib/validation";

/* -------------------------------------------------------------------------- */
/* Draft model — persisted in localStorage, NEVER contains the password.       */
/* -------------------------------------------------------------------------- */

const DRAFT_STORAGE_KEY = "pf.onboarding.draft.v1";
const DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
/** Grace period before the member is handed over to their space. */
const SUCCESS_REDIRECT_SECONDS = 3;

type RoleId = "incube" | "mentor" | "entreprise";

type Draft = {
  version: 1;
  step: 1 | 2;
  role: RoleId;
  firstName: string;
  lastName: string;
  email: string;
  sector: string;
  startupTitle: string;
  pitch: string;
  needsTags: string[];
  needsFree: string;
  expertise: string;
  yearsExperience: string;
  companyName: string;
  position: string;
  updatedAt: string;
};

type FieldKey =
  | "firstName"
  | "lastName"
  | "email"
  | "password"
  | "confirmation"
  | "startupTitle"
  | "companyName"
  | "position"
  | "expertise"
  | "yearsExperience"
  | "sector"
  | "pitch"
  | "needs";

const EMPTY_DRAFT: Draft = {
  version: 1,
  step: 1,
  role: "incube",
  firstName: "",
  lastName: "",
  email: "",
  sector: "",
  startupTitle: "",
  pitch: "",
  needsTags: [],
  needsFree: "",
  expertise: "",
  yearsExperience: "",
  companyName: "",
  position: "",
  updatedAt: "",
};

const ROLES = [
  {
    id: "incube" as const,
    label: "Porteur de projet",
    caption: "Incubé",
    description: "Déposez un dossier d’incubation pour votre startup.",
    icon: Rocket,
  },
  {
    id: "mentor" as const,
    label: "Accompagnateur",
    caption: "Mentor",
    description: "Encadrez des projets et partagez votre expertise.",
    icon: Compass,
  },
  {
    id: "entreprise" as const,
    label: "Investisseur",
    caption: "Entreprise",
    description: "Identifiez des projets alignés à votre stratégie.",
    icon: Building2,
  },
];

const SECTORS = [
  "Tech & SaaS",
  "Industrie & logistique",
  "Santé & biotech",
  "Énergie & climat",
  "Finance & assurance",
  "Commerce & distribution",
  "Éducation & formation",
  "Services B2B",
  "Autre",
];

const NEED_OPTIONS = [
  "Mentorat",
  "Financement",
  "Développement commercial",
  "Juridique & conformité",
  "Produit & tech",
  "Recrutement",
];

const EXPERIENCE_OPTIONS = ["1 à 3 ans", "4 à 7 ans", "8 à 15 ans", "Plus de 15 ans"];

function isRoleId(value: unknown): value is RoleId {
  return value === "incube" || value === "mentor" || value === "entreprise";
}

/** Reads and validates the stored draft, dropping expired or malformed data. */
function readDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Draft>;
    if (parsed.version !== 1 || typeof parsed.updatedAt !== "string") return null;
    if (!isRoleId(parsed.role)) return null;
    const age = Date.now() - new Date(parsed.updatedAt).getTime();
    if (!Number.isFinite(age) || age < 0 || age > DRAFT_TTL_MS) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }
    return {
      ...EMPTY_DRAFT,
      ...parsed,
      version: 1,
      needsTags: Array.isArray(parsed.needsTags)
        ? parsed.needsTags.filter((tag): tag is string => typeof tag === "string")
        : [],
      step: parsed.step === 2 ? 2 : 1,
    };
  } catch {
    return null;
  }
}

/** Local clock label used by the “draft saved” indicator. */
function formatClock(date: Date): string {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function translateSignUpError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("already registered") || normalized.includes("already been registered")) {
    return "Un compte existe déjà avec cette adresse. Connectez-vous ou utilisez le mot de passe oublié.";
  }
  if (normalized.includes("password")) {
    return "Le mot de passe ne respecte pas la politique de sécurité.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many")) {
    return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
  }
  return "La création du compte a échoué. Vérifiez vos informations puis réessayez.";
}

function translateOnboardingError(message: string, code?: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("already exists") || code === "23505") {
    return "Un dossier existe déjà pour ce compte. Connectez-vous pour accéder à votre espace.";
  }
  if (normalized.includes("could not find the function") || code === "PGRST202") {
    return "Le service d’inscription n’est pas encore déployé. Contactez l’administrateur de la plateforme.";
  }
  if (normalized.includes("authentification requise") || code === "42501") {
    return "Votre session a expiré. Rechargez la page puis réessayez.";
  }
  return "L’enregistrement de votre dossier a échoué. Vos informations sont conservées, réessayez.";
}

export default function RegisterWizard() {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [restored, setRestored] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [existingDestination, setExistingDestination] = useState<string | null>(null);
  const [phase, setPhase] = useState<"form" | "success">("form");
  const [completed, setCompleted] = useState<{ role: RoleId; name: string; email: string } | null>(null);

  const activeRole = ROLES.find((role) => role.id === draft.role) ?? ROLES[0];
  const ActiveRoleIcon = activeRole.icon;

  /* ------------------------------ bootstrap ------------------------------ */
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      let userId: string | null = null;
      let destination: string | null = null;
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        userId = user?.id ?? null;

        if (userId) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role,status")
            .eq("id", userId)
            .maybeSingle();
          if (profile) {
            const decision = resolvePostAuthDestination(profile);
            destination = decision.kind === "redirect" ? decision.href : "/login";
          }
        }
      } catch {
        userId = null;
      }
      if (cancelled) return;
      setSessionId(userId);
      setExistingDestination(destination);

      const stored = readDraft();
      if (stored) {
        setDraft({
          ...stored,
          // Without a session the password must be re-entered before submitting.
          step: userId ? stored.step : 1,
        });
        setRestored(true);
        setSavedAt(formatClock(new Date(stored.updatedAt)));
      }
      setHydrated(true);
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ------------------------------ persistence ----------------------------- */
  useEffect(() => {
    if (!hydrated || phase !== "form") return;
    try {
      const payload: Draft = { ...draft, updatedAt: new Date().toISOString() };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Private mode / quota exceeded: onboarding still works in memory.
    }
  }, [draft, hydrated, phase]);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setSavedAt(formatClock(new Date()));
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key as FieldKey];
      return next;
    });
  }

  function selectRole(role: RoleId) {
    setDraft((previous) => ({ ...previous, role }));
    setSavedAt(formatClock(new Date()));
    setErrors({});
  }

  const needsSummary = useMemo(
    () => [...draft.needsTags, draft.needsFree.trim()].filter(Boolean).join(" · ").slice(0, 600),
    [draft.needsTags, draft.needsFree],
  );

  /* ------------------------------ validation ------------------------------ */
  function validateStepOne(): boolean {
    const next: Partial<Record<FieldKey, string>> = {};
    if (sanitizeText(draft.firstName, 80).length < 2) {
      next.firstName = "Indiquez votre prénom (2 caractères minimum).";
    }
    if (sanitizeText(draft.lastName, 80).length < 2) {
      next.lastName = "Indiquez votre nom (2 caractères minimum).";
    }
    if (!isValidEmail(draft.email)) {
      next.email = "Saisissez une adresse e-mail valide.";
    }
    if (!isStrongPassword(password)) {
      next.password = getPasswordErrors(password).join(" ");
    }
    if (confirmation !== password) {
      next.confirmation = "Les deux mots de passe ne correspondent pas.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateStepTwo(): boolean {
    const next: Partial<Record<FieldKey, string>> = {};
    if (draft.role === "incube") {
      if (sanitizeText(draft.startupTitle, 120).length < 2) {
        next.startupTitle = "Le titre de votre startup est requis.";
      }
      if (sanitizeMultilineText(draft.pitch, 1200).length < 40) {
        next.pitch = "Décrivez votre projet en 40 caractères minimum.";
      }
      if (!draft.sector) next.sector = "Sélectionnez le secteur de votre projet.";
      if (needsSummary.length < 10) {
        next.needs = "Sélectionnez au moins un besoin ou précisez-le.";
      }
    } else if (draft.role === "mentor") {
      if (sanitizeText(draft.expertise, 80).length < 2) {
        next.expertise = "Indiquez votre domaine d’expertise.";
      }
      if (!draft.yearsExperience) next.yearsExperience = "Sélectionnez votre expérience.";
      if (sanitizeMultilineText(draft.pitch, 1200).length < 40) {
        next.pitch = "Présentez votre approche en 40 caractères minimum.";
      }
    } else {
      if (sanitizeText(draft.companyName, 120).length < 2) {
        next.companyName = "Indiquez le nom de votre entreprise.";
      }
      if (!draft.sector) next.sector = "Sélectionnez votre secteur d’activité.";
      if (sanitizeText(draft.position, 80).length < 2) {
        next.position = "Indiquez votre fonction.";
      }
      if (sanitizeMultilineText(draft.pitch, 1200).length < 40) {
        next.pitch = "Décrivez vos objectifs en 40 caractères minimum.";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  /* ------------------------------- handlers ------------------------------- */
  function handleStepOne(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!validateStepOne()) return;
    setDraft((previous) => ({ ...previous, step: 2 }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBackToStepOne() {
    setErrors({});
    setFormError("");
    setDraft((previous) => ({ ...previous, step: 1 }));
  }

  /** Shared `complete_onboarding` call: runs only once a session exists. */
  async function persistDossier(): Promise<boolean> {
    const supabase = createClient();
    const firstName = sanitizeText(draft.firstName, 80);
    const lastName = sanitizeText(draft.lastName, 80);
    const title = sanitizeText(draft.startupTitle, 120);
    const pitch = sanitizeMultilineText(draft.pitch, 1200);

    const { error: onboardingError } = await supabase.rpc("complete_onboarding", {
      p_role: draft.role,
      p_first_name: firstName,
      p_last_name: lastName,
      p_project_title: draft.role === "incube" ? title : null,
      p_project_description: draft.role === "incube" ? pitch : null,
      p_project_sector: draft.role === "incube" ? draft.sector : null,
      p_project_needs: draft.role === "incube" ? needsSummary : null,
      p_expertise: draft.role === "mentor" ? sanitizeText(draft.expertise, 80) : draft.sector || null,
      p_years_experience: draft.role === "mentor" ? draft.yearsExperience : null,
      p_company_name: draft.role === "entreprise" ? sanitizeText(draft.companyName, 120) : null,
      p_position: draft.role === "entreprise" ? sanitizeText(draft.position, 80) : null,
      p_bio: draft.role === "incube" ? null : pitch,
    });

    if (onboardingError) {
      setFormError(translateOnboardingError(onboardingError.message, onboardingError.code));
      return false;
    }
    return true;
  }

  /** Drops the draft and switches to the success screen. */
  function completeOnboarding(cleanEmail: string) {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    setCompleted({
      role: draft.role,
      name: `${sanitizeText(draft.firstName, 80)} ${sanitizeText(draft.lastName, 80)}`.trim(),
      email: cleanEmail,
    });
    setPassword("");
    setConfirmation("");
    setPhase("success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitDossier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setFormError("");
    if (!validateStepTwo()) return;

    const cleanEmail = normalizeEmail(draft.email);

    setLoading(true);
    try {
      const supabase = createClient();
      let userId = sessionId;

      if (!userId) {
        // No session yet: the credentials captured in step 1 create the account.
        if (!validateStepOne()) {
          setDraft((previous) => ({ ...previous, step: 1 }));
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              first_name: sanitizeText(draft.firstName, 80),
              last_name: sanitizeText(draft.lastName, 80),
              role: draft.role,
            },
          },
        });

        if (signUpError) {
          setFormError(translateSignUpError(signUpError.message));
          return;
        }
        // Supabase obfuscates already registered accounts (no identity, no session).
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setFormError(
            "Un compte existe déjà avec cette adresse. Connectez-vous ou utilisez le mot de passe oublié.",
          );
          return;
        }
        if (!data.session) {
          // E-mail confirmation must stay disabled: without a session the dossier
          // cannot be provisioned (`complete_onboarding` requires auth.uid()).
          setFormError(
            "Votre compte a été créé mais la session n’a pas pu être ouverte. Vérifiez que la confirmation e-mail est désactivée dans Supabase, puis connectez-vous avec votre mot de passe.",
          );
          return;
        }
        // Direct e-mail + password auth: signUp already wrote the session cookies,
        // so the dossier is provisioned right away with the returned session.
        userId = data.user?.id ?? null;
        if (!userId) {
          setFormError("Aucune session n’a été créée. Réessayez dans quelques instants.");
          return;
        }
        setSessionId(userId);
      }

      if (!(await persistDossier())) return;
      completeOnboarding(cleanEmail);
    } catch {
      setFormError("Une erreur inattendue est survenue. Vos informations sont conservées, réessayez.");
    } finally {
      setLoading(false);
    }
  }

  /* -------------------------------- views --------------------------------- */
  if (phase === "success" && completed) {
    return <SuccessCard role={completed.role} name={completed.name} email={completed.email} />;
  }

  if (existingDestination) {
    return (
      <div className="mx-auto max-w-xl animate-in fade-in slide-in-from-bottom-3 duration-300 rounded-2xl border border-[#e7edf3] bg-white p-8 text-center shadow-sm">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f2f1] text-[#087f71]">
          <ShieldCheck size={28} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-2xl font-bold tracking-[-0.03em] text-[#081e2c]">
          Vous avez déjà un dossier PathForge
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#758396]">
          Cette session est déjà associée à un compte. Retrouvez votre cockpit, ou connectez-vous avec
          un autre compte pour déposer une nouvelle candidature.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href={existingDestination}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-[#087f71] px-5 py-3 text-sm font-semibold text-white transition-all duration-100 hover:bg-[#076c60] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Accéder à mon espace
            <ArrowRight
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white px-5 py-3 text-sm font-semibold text-[#081e2c] transition-all duration-100 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Changer de compte
          </Link>
        </div>
      </div>
    );
  }

  const progress = draft.step === 1 ? 50 : 100;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="animate-in fade-in slide-in-from-bottom-3 duration-300 overflow-hidden rounded-2xl border border-[#e7edf3] bg-white shadow-sm">
        <div className="border-b border-[#e7edf3] p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#087f71]">
                Étape {draft.step} sur 2 · {activeRole.caption}
              </p>
              <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-[-0.03em] text-[#081e2c] sm:text-[30px]">
                {draft.step === 1 ? "Créez votre accès PathForge." : "Composez votre dossier."}
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7edf3] bg-[#f8fafc] px-3 py-1.5 text-[10px] font-semibold text-[#758396]">
              <ShieldCheck size={12} aria-hidden="true" className="text-[#087f71]" />
              {savedAt ? `Brouillon enregistré · ${savedAt}` : "Enregistrement automatique"}
            </span>
          </div>

          <div className="mt-5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f7]">
              <div
                className="h-full rounded-full bg-[#087f71] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between text-[10.5px] font-semibold uppercase tracking-wider">
              <span className="text-[#087f71]">Identité &amp; accès</span>
              <span className={draft.step === 2 ? "text-[#087f71]" : "text-[#a6b2c1]"}>Dossier</span>
            </div>
          </div>

          {restored ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#c5a059]/30 bg-[#fdf7ee] p-3">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-[#c5a059]" aria-hidden="true" />
              <p className="text-[11.5px] leading-relaxed text-[#8a6a35]">
                Nous avons restauré votre brouillon. Reprenez là où vous vous êtes arrêté.
              </p>
            </div>
          ) : null}
        </div>

        {draft.step === 1 ? (
          <form onSubmit={handleStepOne} className="space-y-5 p-6 sm:p-7" noValidate>
            <fieldset>
              <legend className="text-xs font-semibold text-[#25364a]">Votre rôle</legend>
              <div role="radiogroup" aria-label="Votre rôle" className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                {ROLES.map((role) => {
                  const Icon = role.icon;
                  const isSelected = draft.role === role.id;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => selectRole(role.id)}
                      className={`group flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 ${
                        isSelected
                          ? "border-[#087f71] bg-[#f2f9f8] shadow-sm"
                          : "border-[#e7edf3] bg-white hover:-translate-y-0.5 hover:shadow-md"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                          isSelected ? "bg-[#087f71] text-white" : "bg-[#f4f6fb] text-[#758396]"
                        }`}
                      >
                        <Icon size={15} aria-hidden="true" />
                      </span>
                      <span className="text-[12.5px] font-bold leading-tight text-[#081e2c]">
                        {role.label}
                      </span>
                      <span className="text-[10px] leading-snug text-[#758396]">{role.description}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="register-first-name"
                label="Prénom"
                value={draft.firstName}
                onChange={(value) => update("firstName", value)}
                placeholder="Jason"
                autoComplete="given-name"
                maxLength={80}
                error={errors.firstName}
                disabled={loading}
              />
              <TextField
                id="register-last-name"
                label="Nom"
                value={draft.lastName}
                onChange={(value) => update("lastName", value)}
                placeholder="Moreau"
                autoComplete="family-name"
                maxLength={80}
                error={errors.lastName}
                disabled={loading}
              />
            </div>

            <TextField
              id="register-email"
              label="Adresse e-mail"
              type="email"
              value={draft.email}
              onChange={(value) => update("email", value)}
              placeholder="prenom@entreprise.fr"
              autoComplete="email"
              maxLength={254}
              error={errors.email}
              disabled={loading}
              icon={<Mail size={16} aria-hidden="true" />}
            />

            <PasswordField
              label="Mot de passe"
              name="password"
              value={password}
              onChange={(value) => {
                setPassword(value);
                setErrors((previous) => ({ ...previous, password: undefined }));
              }}
              autoComplete="new-password"
              placeholder="8 caractères, majuscule, chiffre, symbole"
              showStrength
              disabled={loading}
              error={errors.password}
            />

            <PasswordField
              label="Confirmer le mot de passe"
              name="password-confirmation"
              value={confirmation}
              onChange={(value) => {
                setConfirmation(value);
                setErrors((previous) => ({ ...previous, confirmation: undefined }));
              }}
              autoComplete="new-password"
              placeholder="Répétez le mot de passe"
              disabled={loading}
              error={
                errors.confirmation ??
                (confirmation.length > 0 && confirmation !== password
                  ? "Les deux mots de passe ne correspondent pas."
                  : undefined)
              }
            />

            {formError ? <FormError message={formError} /> : null}

            <button
              type="submit"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087f71] text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
            >
              Continuer vers mon dossier
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </button>

            <p className="text-center text-[11px] leading-relaxed text-[#758396]">
              En continuant, vous acceptez que PathForge examine les informations transmises dans le
              cadre de la sélection des projets.
            </p>
          </form>
        ) : (
          <form onSubmit={(event) => void submitDossier(event)} className="space-y-5 p-6 sm:p-7" noValidate>
            {draft.role === "incube" ? (
              <>
                <TextField
                  id="register-startup-title"
                  label="Titre de la startup"
                  value={draft.startupTitle}
                  onChange={(value) => update("startupTitle", value)}
                  placeholder="Nova Logistics"
                  maxLength={120}
                  error={errors.startupTitle}
                  disabled={loading}
                />

                <TextAreaField
                  id="register-pitch"
                  label="Pitch du projet"
                  value={draft.pitch}
                  onChange={(value) => update("pitch", value)}
                  placeholder="Le problème que vous résolvez, votre solution, votre traction actuelle et votre ambition à 3 ans."
                  maxLength={1200}
                  error={errors.pitch}
                  hint="40 caractères minimum. Ce pitch est transmis tel quel à l’équipe de sélection."
                  disabled={loading}
                />

                <SelectField
                  id="register-sector"
                  label="Secteur d’activité"
                  value={draft.sector}
                  onChange={(value) => update("sector", value)}
                  options={SECTORS}
                  placeholder="Sélectionnez un secteur"
                  error={errors.sector}
                  disabled={loading}
                />

                <div>
                  <span className="block text-xs font-semibold text-[#25364a]">Besoins principaux</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {NEED_OPTIONS.map((need) => {
                      const isSelected = draft.needsTags.includes(need);
                      return (
                        <button
                          key={need}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            update(
                              "needsTags",
                              isSelected
                                ? draft.needsTags.filter((tag) => tag !== need)
                                : [...draft.needsTags, need],
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 ${
                            isSelected
                              ? "border-[#087f71] bg-[#e6f2f1] text-[#087f71]"
                              : "border-[#e7edf3] bg-white text-[#758396] hover:border-[#c5a059] hover:text-[#081e2c]"
                          }`}
                        >
                          {isSelected ? <Check size={12} aria-hidden="true" /> : null}
                          {need}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3">
                    <label
                      htmlFor="register-needs"
                      className="block text-[11.5px] font-medium text-[#758396]"
                    >
                      Précisez vos besoins (optionnel)
                    </label>
                    <textarea
                      id="register-needs"
                      value={draft.needsFree}
                      onChange={(event) => update("needsFree", event.target.value)}
                      maxLength={400}
                      rows={3}
                      disabled={loading}
                      placeholder="Ce que vous attendez du programme : accès marché, structuration, réseau…"
                      className="mt-1.5 w-full resize-y rounded-xl border border-[#dfe6ed] bg-white px-3.5 py-3 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:border-[#087f71] focus:ring-2 focus:ring-[#087f71]/15 disabled:bg-[#f8fafc]"
                    />
                  </div>
                  {errors.needs ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#9c4436]">
                      <AlertCircle size={12} aria-hidden="true" />
                      {errors.needs}
                    </p>
                  ) : null}
                </div>
              </>
            ) : draft.role === "mentor" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="register-expertise"
                    label="Domaine d’expertise"
                    value={draft.expertise}
                    onChange={(value) => update("expertise", value)}
                    placeholder="Go-to-market B2B"
                    maxLength={80}
                    error={errors.expertise}
                    disabled={loading}
                  />
                  <SelectField
                    id="register-experience"
                    label="Années d’expérience"
                    value={draft.yearsExperience}
                    onChange={(value) => update("yearsExperience", value)}
                    options={EXPERIENCE_OPTIONS}
                    placeholder="Sélectionnez"
                    error={errors.yearsExperience}
                    disabled={loading}
                  />
                </div>

                <SelectField
                  id="register-mentor-sector"
                  label="Secteur principal"
                  value={draft.sector}
                  onChange={(value) => update("sector", value)}
                  options={SECTORS}
                  placeholder="Sélectionnez un secteur"
                  disabled={loading}
                />

                <TextAreaField
                  id="register-bio"
                  label="Présentation de votre approche"
                  value={draft.pitch}
                  onChange={(value) => update("pitch", value)}
                  placeholder="Votre parcours, les types de projets que vous savez accélérer et votre disponibilité."
                  maxLength={1200}
                  error={errors.pitch}
                  hint="40 caractères minimum."
                  disabled={loading}
                />
              </>
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="register-company"
                    label="Nom de l’entreprise"
                    value={draft.companyName}
                    onChange={(value) => update("companyName", value)}
                    placeholder="Atlas Industries"
                    maxLength={120}
                    error={errors.companyName}
                    disabled={loading}
                  />
                  <TextField
                    id="register-position"
                    label="Fonction"
                    value={draft.position}
                    onChange={(value) => update("position", value)}
                    placeholder="Directeur innovation"
                    maxLength={80}
                    error={errors.position}
                    disabled={loading}
                  />
                </div>

                <SelectField
                  id="register-company-sector"
                  label="Secteur d’activité"
                  value={draft.sector}
                  onChange={(value) => update("sector", value)}
                  options={SECTORS}
                  placeholder="Sélectionnez un secteur"
                  error={errors.sector}
                  disabled={loading}
                />

                <TextAreaField
                  id="register-objectives"
                  label="Objectifs de partenariat"
                  value={draft.pitch}
                  onChange={(value) => update("pitch", value)}
                  placeholder="Types de projets recherchés, formats de collaboration envisagés, horizon d’investissement."
                  maxLength={1200}
                  error={errors.pitch}
                  hint="40 caractères minimum."
                  disabled={loading}
                />
              </>
            )}

            {formError ? <FormError message={formError} /> : null}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={goBackToStepOne}
                disabled={loading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white px-4 text-[13px] font-semibold text-[#081e2c] transition-all duration-100 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 disabled:opacity-60"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                Identifiants
              </button>

              <button
                type="submit"
                disabled={loading}
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#087f71] px-5 text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    Transmission du dossier…
                  </>
                ) : (
                  <>
                    {sessionId ? "Finaliser mon dossier" : "Créer mon compte & transmettre"}
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      <aside className="space-y-4">
        <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 rounded-2xl border border-[#e7edf3] bg-white p-5 shadow-sm lg:sticky lg:top-24">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#758396]">
            Récapitulatif
          </p>

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#e7edf3] bg-[#f8fafc] p-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#081e2c] text-white">
              <ActiveRoleIcon size={16} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-bold text-[#081e2c]">{activeRole.label}</p>
              <p className="text-[10.5px] uppercase tracking-wider text-[#758396]">
                {activeRole.caption}
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-2.5 text-[11.5px]">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#758396]">Identité</dt>
              <dd className="max-w-[170px] truncate text-right font-semibold text-[#081e2c]">
                {`${draft.firstName} ${draft.lastName}`.trim() || "À compléter"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#758396]">E-mail</dt>
              <dd className="max-w-[170px] truncate text-right font-semibold text-[#081e2c]">
                {draft.email || "À compléter"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#758396]">
                {draft.role === "incube" ? "Projet" : draft.role === "mentor" ? "Expertise" : "Entreprise"}
              </dt>
              <dd className="max-w-[170px] truncate text-right font-semibold text-[#081e2c]">
                {(draft.role === "incube"
                  ? draft.startupTitle
                  : draft.role === "mentor"
                    ? draft.expertise
                    : draft.companyName) || "À compléter"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[#758396]">Secteur</dt>
              <dd className="max-w-[170px] truncate text-right font-semibold text-[#081e2c]">
                {draft.sector || "À compléter"}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-xl border border-[#087f71]/20 bg-[#f2f9f8] p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#087f71]">
              <Target size={12} aria-hidden="true" />
              {draft.role === "incube" ? "Revue administrative requise" : "Accès immédiat après validation"}
            </p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-[#536579]">
              {draft.role === "incube"
                ? "Votre dossier sera examiné avant l’ouverture de votre cockpit incubé."
                : "Votre compte est activé dès la transmission de votre dossier."}
            </p>
          </div>

          <p className="mt-4 border-t border-[#e7edf3] pt-3 text-[10px] leading-relaxed text-[#758396]">
            Votre brouillon est enregistré sur cet appareil pendant 14 jours. Le mot de passe n’est
            jamais conservé.
          </p>
        </div>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Presentational helpers                                                     */
/* -------------------------------------------------------------------------- */

function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-2.5 rounded-xl border border-[#e7edf3] bg-[#fdf1ee] p-3.5 text-[12.5px] leading-relaxed text-[#9c4436]"
    >
      <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: "text" | "email";
  autoComplete?: string;
  maxLength: number;
  error?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
};

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  autoComplete,
  maxLength,
  error,
  disabled,
  icon,
}: TextFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#25364a]">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a6b2c1]">
            {icon}
          </span>
        ) : null}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          disabled={disabled}
          required
          aria-invalid={error ? true : undefined}
          className={`h-11 w-full rounded-xl border bg-white pr-3.5 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f8fafc] ${
            icon ? "pl-10" : "pl-3.5"
          } ${
            error
              ? "border-[#c5a059] focus:border-[#c5a059] focus:ring-[#c5a059]/15"
              : "border-[#dfe6ed] focus:border-[#087f71] focus:ring-[#087f71]/15"
          }`}
        />
      </div>
      {error ? (
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#9c4436]">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

type TextAreaFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength: number;
  hint?: string;
  error?: string;
  disabled?: boolean;
};

function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  hint,
  error,
  disabled,
}: TextAreaFieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="block text-xs font-semibold text-[#25364a]">
          {label}
        </label>
        <span className="text-[10px] font-medium tabular-nums text-[#a6b2c1]">
          {value.length}/{maxLength}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        rows={5}
        disabled={disabled}
        required
        aria-invalid={error ? true : undefined}
        className={`w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f8fafc] ${
          error
            ? "border-[#c5a059] focus:border-[#c5a059] focus:ring-[#c5a059]/15"
            : "border-[#dfe6ed] focus:border-[#087f71] focus:ring-[#087f71]/15"
        }`}
      />
      {error ? (
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#9c4436]">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-[#758396]">{hint}</p>
      ) : null}
    </div>
  );
}

type SelectFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  error?: string;
  disabled?: boolean;
};

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
  disabled,
}: SelectFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#25364a]">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        required
        aria-invalid={error ? true : undefined}
        className={`h-11 w-full rounded-xl border bg-white px-3 text-sm text-[#081e2c] outline-none transition-all duration-200 focus:ring-2 disabled:cursor-not-allowed disabled:bg-[#f8fafc] ${
          error
            ? "border-[#c5a059] focus:border-[#c5a059] focus:ring-[#c5a059]/15"
            : "border-[#dfe6ed] focus:border-[#087f71] focus:ring-[#087f71]/15"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option} className="text-[#081e2c]">
            {option}
          </option>
        ))}
      </select>
      {error ? (
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#9c4436]">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SuccessCard({ role, name, email }: { role: RoleId; name: string; email: string }) {
  const router = useRouter();
  const isIncube = role === "incube";
  // `complete_onboarding` forces incube → 'pending' and mentor/entreprise → 'active',
  // so the role alone determines the destination resolved by the proxy guard.
  const destination = isIncube ? "/pending" : role === "mentor" ? "/mentor" : "/entreprise";
  const [secondsLeft, setSecondsLeft] = useState(SUCCESS_REDIRECT_SECONDS);

  // The session already exists (verified code, or confirmations disabled at
  // signUp): hand the member over to the space their status unlocks, without
  // asking for another click.
  useEffect(() => {
    if (secondsLeft <= 0) {
      router.replace(destination);
      router.refresh();
      return;
    }
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, destination, router]);

  return (
    <div className="mx-auto max-w-xl animate-in fade-in slide-in-from-bottom-3 duration-300 overflow-hidden rounded-2xl border border-[#e7edf3] bg-white shadow-sm">
      <div className="relative overflow-hidden bg-[#081e2c] px-6 py-8 text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#087f71] opacity-30 blur-3xl"
        />
        <span className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-[#5fd3c1] ring-1 ring-white/15">
          <CheckCircle2 size={30} aria-hidden="true" />
        </span>
        <h2 className="relative mt-5 text-[24px] font-bold tracking-[-0.03em] text-white">
          {isIncube ? "Dossier transmis pour revue" : "Votre accès est prêt"}
        </h2>
        <p className="relative mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-white/65">
          {isIncube
            ? "Votre candidature est enregistrée. L’équipe PathForge l’examine et vous recevrez une notification par e-mail dès la décision."
            : "Votre dossier est enregistré et votre compte est actif. Vous pouvez accéder dès maintenant à votre espace."}
        </p>
      </div>

      <div className="p-6">
        <dl className="space-y-2.5 rounded-xl border border-[#e7edf3] bg-[#f8fafc] p-4 text-[12px]">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#758396]">Titulaire</dt>
            <dd className="font-semibold text-[#081e2c]">{name}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#758396]">Adresse e-mail</dt>
            <dd className="max-w-[220px] truncate font-semibold text-[#081e2c]">{email}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#758396]">Statut du compte</dt>
            <dd>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                  isIncube
                    ? "bg-[#c5a059]/12 text-[#a8813c]"
                    : "bg-[#e6f2f1] text-[#087f71]"
                }`}
              >
                {isIncube ? "En attente" : "Actif"}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            href={destination}
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#087f71] text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
          >
            {isIncube ? "Suivre l’avancement de mon dossier" : "Accéder à mon espace"}
            <ArrowRight
              size={16}
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white text-[13px] font-semibold text-[#081e2c] transition-all duration-100 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Retour à l’accueil
          </Link>
        </div>

        <p
          role="status"
          aria-live="polite"
          className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-[#f8fafc] px-3 py-2 text-[10.5px] font-semibold text-[#758396]"
        >
          <Loader2 size={12} className="animate-spin text-[#087f71]" aria-hidden="true" />
          {secondsLeft > 0
            ? `Redirection automatique dans ${secondsLeft} s`
            : "Redirection en cours…"}
        </p>

        <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#758396]">
          <Mail size={12} className="mt-0.5 shrink-0 text-[#087f71]" aria-hidden="true" />
          Une notification sera envoyée à {email} à chaque décision administrative.
        </p>
      </div>
    </div>
  );
}
