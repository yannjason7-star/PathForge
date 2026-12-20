import { connection } from "next/server";
import FormationsClient from "@/components/incube/FormationsClient";
import { requireUser } from "@/lib/auth/server";

export const instant = false;

export default async function FormationsPage() {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;

  // On récupère toutes les formations et les progressions de l'utilisateur
  const [formationsRes, progressionsRes] = await Promise.all([
    supabase.from("formations").select("*"),
    supabase.from("progressions").select("*").eq("user_id", currentUserId)
  ]);

  return (
    <div className="page-enter">
      <FormationsClient 
        initialFormations={formationsRes.data || []} 
        initialProgressions={progressionsRes.data || []} 
        userId={currentUserId}
      />
    </div>
  );
}