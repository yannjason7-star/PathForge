import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CheckCircle2, Clock, Hourglass, Mail, ShieldCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import SignOutButton from "@/components/auth/SignOutButton";
import { createClient } from "@/lib/supabase/server";
import { resolvePostAuthDestination } from "@/lib/auth/routing";

export const instant = false;

const STEPS = [
  {
    title: "Dossier reçu",
    description: "Votre candidature et les informations de votre projet sont enregistrées.",
    state: "done" as const,
  },
  {
    title: "Revue administrative",
    description: "L’équipe PathForge vérifie la complétude et la cohérence de votre dossier.",
    state: "current" as const,
  },
  {
    title: "Activation & notification",
    description: "Votre espace incubé est ouvert et un e-mail de confirmation vous est envoyé.",
    state: "next" as const,
  },
];

/**
 * Waiting room for accounts whose KYC dossier is still `pending`.
 * Server-verified: an active account is bounced to its dashboard so the
 * screen can never be used to bypass the role guard.
 */
export default async function PendingPage() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role,status,first_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    redirect("/login?error=profile_missing");
  }

  const decision = resolvePostAuthDestination(profile);

  if (decision.kind === "error") {
    redirect(`/login?error=${decision.code}`);
  }

  if (decision.href !== "/pending") {
    redirect(decision.href);
  }

  const firstName = profile.first_name?.trim();

  return (
    <AuthShell
      kicker="Dossier en analyse"
      title={firstName ? `${firstName}, votre dossier est en cours d’examen.` : "Votre dossier est en cours d’examen."}
      description="Votre candidature a bien été transmise. Un administrateur PathForge la vérifie avant d’ouvrir votre espace incubé."
      panelTitle="L’exigence de sélection protège la qualité de l’accompagnement."
      panelDescription="Chaque dossier est étudié individuellement afin d’aligner votre projet avec les mentors et les formations les plus pertinents."
      footer={
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-semibold text-[#087f71] transition-colors hover:text-[#076c60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Retour à l’accueil
        </Link>
      }
    >
      <div className="animate-in fade-in slide-in-from-bottom-3 duration-300 space-y-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e6f2f1] text-[#087f71]">
            <Hourglass size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[13px] font-bold text-[#081e2c]">Statut : en attente d’activation</p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#758396]">
              Aucune action n’est requise de votre part pour le moment.
            </p>
          </div>
        </div>

        <ol className="space-y-3">
          {STEPS.map((step, index) => {
            const isDone = step.state === "done";
            const isCurrent = step.state === "current";
            return (
              <li
                key={step.title}
                className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all duration-200 ${
                  isCurrent
                    ? "border-[#087f71]/25 bg-[#f2f9f8]"
                    : "border-[#e7edf3] bg-white"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    isDone
                      ? "bg-[#087f71] text-white"
                      : isCurrent
                        ? "border border-[#087f71]/30 bg-white text-[#087f71]"
                        : "border border-[#dfe6ed] bg-[#f8fafc] text-[#a6b2c1]"
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : isCurrent ? (
                    <Clock size={12} aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[12.5px] font-semibold text-[#081e2c]">
                    {step.title}
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#c5a059]/12 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#a8813c]">
                        <span className="h-1 w-1 animate-pulse rounded-full bg-[#c5a059]" aria-hidden="true" />
                        En cours
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#758396]">{step.description}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="flex items-start gap-2.5 rounded-xl border border-[#e7edf3] bg-[#f8fafc] p-3.5">
          <Mail size={14} className="mt-0.5 shrink-0 text-[#087f71]" aria-hidden="true" />
          <p className="text-[11.5px] leading-relaxed text-[#536579]">
            Un e-mail de confirmation sera envoyé à{" "}
            <span className="font-semibold text-[#081e2c]">{user.email ?? "votre adresse"}</span> dès
            l’activation de votre compte.
          </p>
        </div>

        <div className="space-y-2 border-t border-[#e7edf3] pt-4">
          <SignOutButton
            label="Se déconnecter"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#e7edf3] bg-white text-[13px] font-semibold text-[#081e2c] transition-all duration-100 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 disabled:opacity-60"
          />
          <p className="flex items-center justify-center gap-1.5 text-[10.5px] text-[#758396]">
            <ShieldCheck size={11} aria-hidden="true" className="text-[#087f71]" />
            Vos données restent privées jusqu’à validation.
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
