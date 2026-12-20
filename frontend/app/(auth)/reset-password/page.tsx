import Link from "next/link";
import { connection } from "next/server";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "./ResetPasswordForm";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ResetPasswordPage() {
  await connection();
  const supabase = await createClient();

  // A recovery link always yields a session through /auth/callback.
  // Without it, the page must not expose the password form.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <AuthShell
        kicker="Lien expiré"
        title="Ce lien n’est plus valide."
        description="Les liens de réinitialisation sont à usage unique et expirent rapidement pour protéger votre compte."
        footer={
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-semibold text-[#087f71] transition-colors hover:text-[#076c60]"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Retour à la connexion
          </Link>
        }
      >
        <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-[#e7edf3] bg-[#fdf7ee] p-4">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#c5a059]" aria-hidden="true" />
            <p className="text-[12.5px] leading-relaxed text-[#8a6a35]">
              Demandez un nouveau lien : il sera envoyé à l’adresse associée à votre compte PathForge.
            </p>
          </div>
          <Link
            href="/forgot-password"
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#087f71] text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2"
          >
            Demander un nouveau lien
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker="Nouveau mot de passe"
      title="Sécurisez à nouveau votre accès."
      description="Choisissez un mot de passe conforme à la politique de sécurité PathForge, puis reconnectez-vous."
      panelTitle="La sécurité des comptes fait partie du produit."
      panelDescription="Chaque accès est cloisonné par rôle. Un mot de passe robuste est la première barrière de vos dossiers d’incubation."
      footer={
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-[#087f71] transition-colors hover:text-[#076c60]"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Retour à la connexion
        </Link>
      }
    >
      <ResetPasswordForm email={user.email ?? null} />
    </AuthShell>
  );
}
