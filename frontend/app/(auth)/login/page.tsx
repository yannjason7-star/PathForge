"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, LockKeyhole, Mail } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import PasswordField from "@/components/auth/PasswordField";
import { createClient } from "@/lib/supabase/client";
import {
  AUTH_ERROR_MESSAGES,
  getAuthErrorMessage,
  resolvePostAuthDestination,
} from "@/lib/auth/routing";
import { isValidEmail, normalizeEmail } from "@/lib/validation";

const SHELL_COPY = {
  kicker: "Espace membre",
  title: "Content de vous revoir.",
  description:
    "Connectez-vous pour retrouver vos projets, vos sessions de mentorat et vos formations.",
};

/** Maps raw Supabase auth errors to product-level French copy. */
function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Adresse e-mail ou mot de passe incorrect.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Votre adresse e-mail n’est pas encore confirmée. Contactez un administrateur PathForge pour débloquer votre accès.";
  }
  if (normalized.includes("too many requests") || normalized.includes("rate limit")) {
    return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
  }
  if (normalized.includes("fetch") || normalized.includes("network")) {
    return "Connexion au service impossible. Vérifiez votre réseau puis réessayez.";
  }
  return "La connexion a échoué. Vérifiez vos identifiants puis réessayez.";
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const queryError = searchParams.get("error");
  const queryMessage = searchParams.get("message");
  const bannerError = queryError ? getAuthErrorMessage(queryError, "") : "";
  const bannerMessage =
    queryMessage === "password_updated"
      ? "Votre mot de passe a été mis à jour. Connectez-vous avec vos nouveaux identifiants."
      : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");

    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      setError("Saisissez une adresse e-mail valide (ex. prenom@entreprise.fr).");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (signInError) {
        setError(translateAuthError(signInError.message));
        return;
      }
      if (!data.user) {
        setError("Aucune session n’a été créée. Réessayez dans quelques instants.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role,status")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        setError("Impossible de charger votre profil. Réessayez ou contactez un administrateur.");
        return;
      }

      const decision = resolvePostAuthDestination(profile);
      if (decision.kind === "error") {
        // Never keep a live session for a refused or unsupported account.
        await supabase.auth.signOut();
        setError(
          decision.code === "profile_missing"
            ? "Aucun dossier n’est rattaché à ce compte. Reprenez votre candidature depuis la page d’inscription."
            : AUTH_ERROR_MESSAGES[decision.code],
        );
        return;
      }

      router.replace(decision.href);
      router.refresh();
    } catch {
      setError("Une erreur inattendue est survenue. Réessayez dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      kicker={SHELL_COPY.kicker}
      title={SHELL_COPY.title}
      description={SHELL_COPY.description}
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#087f71] transition-colors hover:text-[#076c60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Postuler à l’incubation
          </Link>
        </>
      }
    >
      <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
        {bannerError ? (
          <div
            role="alert"
            className="animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-2.5 rounded-xl border border-[#e7edf3] bg-[#fdf7ee] p-3.5 text-[12.5px] leading-relaxed text-[#8a6a35]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{bannerError}</span>
          </div>
        ) : null}

        {bannerMessage ? (
          <div
            role="status"
            className="animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-2.5 rounded-xl border border-[#087f71]/20 bg-[#e6f2f1] p-3.5 text-[12.5px] leading-relaxed text-[#087f71]"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{bannerMessage}</span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-xs font-semibold text-[#25364a]">
            Adresse e-mail
          </label>
          <div className="relative">
            <Mail
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a6b2c1]"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="prenom@entreprise.fr"
              disabled={loading}
              required
              aria-invalid={error && !isValidEmail(email) ? true : undefined}
              className="h-12 w-full rounded-xl border border-[#dfe6ed] bg-white pl-10 pr-3.5 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:border-[#087f71] focus:ring-2 focus:ring-[#087f71]/15 disabled:cursor-not-allowed disabled:bg-[#f8fafc]"
            />
          </div>
        </div>

        <PasswordField
          label="Mot de passe"
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          disabled={loading}
        />

        <div className="-mt-1 flex justify-end">
          <Link
            href="/forgot-password"
            className="rounded text-[11.5px] font-semibold text-[#758396] transition-colors hover:text-[#087f71] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            Mot de passe oublié ?
          </Link>
        </div>

        {error ? (
          <div
            role="alert"
            className="animate-in fade-in slide-in-from-top-2 duration-200 flex items-start gap-2.5 rounded-xl border border-[#e7edf3] bg-[#fdf1ee] p-3.5 text-[12.5px] leading-relaxed text-[#9c4436]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087f71] text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              Connexion en cours…
            </>
          ) : (
            <>
              Se connecter
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              />
            </>
          )}
        </button>

        <p className="flex items-start gap-1.5 pt-1 text-[11px] leading-relaxed text-[#758396]">
          <LockKeyhole size={12} className="mt-0.5 shrink-0 text-[#087f71]" aria-hidden="true" />
          Accès réservé aux comptes validés par l’équipe PathForge. Les dossiers en attente sont
          redirigés vers l’écran de suivi.
        </p>
      </form>
    </AuthShell>
  );
}

function LoginFallback() {
  return (
    <AuthShell kicker={SHELL_COPY.kicker} title={SHELL_COPY.title} description={SHELL_COPY.description}>
      <div className="space-y-4" aria-hidden="true">
        <div className="h-4 w-28 rounded bg-[#eef2f7]" />
        <div className="h-12 w-full rounded-xl bg-[#eef2f7]" />
        <div className="h-4 w-32 rounded bg-[#eef2f7]" />
        <div className="h-12 w-full rounded-xl bg-[#eef2f7]" />
        <div className="h-12 w-full rounded-xl bg-[#e6f2f1]" />
      </div>
    </AuthShell>
  );
}
