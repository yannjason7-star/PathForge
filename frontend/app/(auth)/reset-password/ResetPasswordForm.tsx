"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import PasswordField from "@/components/auth/PasswordField";
import { createClient } from "@/lib/supabase/client";
import { getPasswordErrors, isStrongPassword } from "@/lib/validation";

type ResetPasswordFormProps = {
  email: string | null;
};

export default function ResetPasswordForm({ email }: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");

    if (!isStrongPassword(password)) {
      setError(`Mot de passe trop faible : ${getPasswordErrors(password).join(" ")}`);
      return;
    }
    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        const message = updateError.message.toLowerCase();
        if (message.includes("session") || message.includes("jwt")) {
          setError("Votre lien a expiré. Demandez une nouvelle réinitialisation.");
        } else {
          setError("La mise à jour du mot de passe a échoué. Réessayez dans quelques instants.");
        }
        return;
      }

      // The recovery session must not stay active after the reset.
      await supabase.auth.signOut();
      router.replace("/login?message=password_updated");
      router.refresh();
    } catch {
      setError("Une erreur inattendue est survenue. Réessayez dans quelques instants.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {email ? (
        <div className="flex items-start gap-2 rounded-xl border border-[#e7edf3] bg-[#f8fafc] p-3.5">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#087f71]" aria-hidden="true" />
          <p className="text-[12px] leading-relaxed text-[#536579]">
            Réinitialisation pour <span className="font-semibold text-[#081e2c]">{email}</span>.
          </p>
        </div>
      ) : null}

      <PasswordField
        label="Nouveau mot de passe"
        name="new-password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        placeholder="Choisissez un mot de passe robuste"
        showStrength
        disabled={loading}
      />

      <PasswordField
        label="Confirmer le mot de passe"
        name="confirm-password"
        value={confirmation}
        onChange={setConfirmation}
        autoComplete="new-password"
        placeholder="Répétez le mot de passe"
        disabled={loading}
        error={
          confirmation.length > 0 && confirmation !== password
            ? "Les deux mots de passe ne correspondent pas."
            : undefined
        }
      />

      {password.length > 0 && confirmation.length > 0 && password === confirmation ? (
        <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#087f71]">
          <CheckCircle2 size={13} aria-hidden="true" />
          Les mots de passe correspondent.
        </p>
      ) : null}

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
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087f71] text-sm font-semibold text-white shadow-sm transition-all duration-100 hover:bg-[#076c60] hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            Mise à jour…
          </>
        ) : (
          "Enregistrer le nouveau mot de passe"
        )}
      </button>

      <p className="pt-1 text-[11px] leading-relaxed text-[#758396]">
        Après validation, votre session de récupération est fermée et vous serez invité à vous
        reconnecter avec vos nouveaux identifiants.
      </p>
    </form>
  );
}
