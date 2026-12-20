import { connection } from "next/server";
import type { Database } from "@/lib/database.types";
import ProjectClient from "@/components/incube/ProjectClient";
import { requireUser } from "@/lib/auth/server";

export const instant = false;

export default async function ProjectPage() {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;

  // 1. Récupération du projet de l'incubé
  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("incube_id", currentUserId)
    .single();

  let deliverables: Database["public"]["Tables"]["deliverables"]["Row"][] = [];

  // 2. Si un projet existe, on récupère son historique de livrables
  if (project?.id) {
    const { data } = await supabase
      .from("deliverables")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false });
      
    if (data) deliverables = data;
  }

  return (
    <div className="page-enter">
      <ProjectClient 
        project={project} 
        initialDeliverables={deliverables} 
      />
    </div>
  );
}