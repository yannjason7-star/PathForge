import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { AlertCircle } from "lucide-react";
import UserTableClient from "@/components/admin/UserTableClient";

export const instant = false;

export default async function AdminUsersPage() {
  await connection();
  const supabase = await createClient();

  const [profilesResult, projectsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, first_name, last_name, email, role, status, created_at, expertise, years_experience, company_name, position, bio",
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("id, title, description, sector, needs, status, incube_id, mentor_id, created_at")
      .order("created_at", { ascending: false }),
  ]);

  const loadError = profilesResult.error ?? projectsResult.error;

  return (
    <div className="space-y-8 pb-10 page-enter">
      <div>
        <h1 className="text-3xl font-bold text-[#081e2c] mb-2">Gestion des Utilisateurs & KYC</h1>
        <p className="text-[#758396] text-sm font-medium">
          Contrôlez les accès, examinez les nouveaux inscrits et activez les comptes sur la plateforme.
        </p>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#e7edf3] bg-[#fdf1ee] p-4 text-[12.5px] leading-relaxed text-[#9c4436]"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Certaines données n’ont pas pu être chargées ({loadError.message}). Rechargez la page ou
            vérifiez vos droits administrateur.
          </span>
        </div>
      ) : null}

      <UserTableClient
        initialProfiles={profilesResult.data ?? []}
        initialProjects={projectsResult.data ?? []}
      />
    </div>
  );
}