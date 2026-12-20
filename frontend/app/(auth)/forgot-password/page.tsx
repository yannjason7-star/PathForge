"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/client";
import { isValidEmail, normalizeEmail } from "@/lib/validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");

    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail)) {
      setError("Saisissez une adresse e-mail valide (ex. prenom@entreprise.fr).");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      // Always display the same neutral confirmation: never reveal whether
      // the address is registered (account enumeration protection).
      setSentTo(cleanEmail);
    } catch {
      setError("Envoi impossible pour le moment. Vérifiez votre réseau puis réessayez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      kicker="Récupération d’accès"
      title="Réinitialisez votre mot de passe."
      description="Indiquez l’adresse e-mail associée à votre compte PathForge. Vous recevrez un lien sécurisé valable une heure."
      panelTitle="Un accès perdu ne doit jamais bloquer un projet."
      panelDescription="Le lien de réinitialisation est à usage unique. Votre mot de passe actuel reste valide jusqu’à la validation du nouveau."
      footer={
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-[#087f71] transition-colors hover:text-[#076c60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Retour à la connexion
        </Link>
      }
    >
      {sentTo ? (
        <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#087f71]/20 bg-[#e6f2f1] p-4">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#087f71]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-[13px] font-semibold text-[#081e2c]">Demande enregistrée</p>
              <p className="text-[12px] leading-relaxed text-[#536579]">
                Si un compte est associé à <span className="font-semibold text-[#081e2c]">{sentTo}</span>,
                vous recevrez un e-mail contenant un lien de réinitialisation. Pensez à vérifier vos
                indésirables.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white text-[13px] font-semibold text-[#081e2c] transition-all duration-100 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            <Send size={14} aria-hidden="true" className="text-[#087f71]" />
            Utiliser une autre adresse
          </button>
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="recovery-email" className="block text-xs font-semibold text-[#25364a]">
              Adresse e-mail du compte
            </label>
            <div className="relative">
              <Mail
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a6b2c1]"
              />
              <input
                id="recovery-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="prenom@entreprise.fr"
                disabled={loading}
                required
                className="h-12 w-full rounded-xl border border-[#dfe6ed] bg-white pl-10 pr-3.5 text-sm text-[#081e2c] outline-none transition-all duration-200 placeholder:text-[#a6b2c1] focus:border-[#087f71] focus:ring-2 focus:ring-[#087f71]/15 disabled:cursor-not-allowed disabled:bg-[#f8fafc]"
              />
            </div>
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
                Envoi du lien…
              </>
            ) : (
              <>
                Recevoir le lien de réinitialisation
                <Send
                  size={15}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </>
            )}
          </button>

          <p className="pt-1 text-[11px] leading-relaxed text-[#758396]">
            Par sécurité, la réponse est identique que l’adresse soit enregistrée ou non. Aucun compte
            n’est créé ni modifié par cette demande.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
