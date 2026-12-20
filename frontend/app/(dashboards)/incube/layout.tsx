import { Suspense } from "react";
import IncubeSidebar from "@/components/incube/IncubeSidebar";
import IncubeHeader from "@/components/incube/IncubeHeader";
import { ShieldAlert } from "lucide-react";
import { requireUser } from "@/lib/auth/server";
import { connection } from "next/server";
import { MobileNavProvider } from "@/components/layout/MobileNavContext";
import AmbientGlow from "@/components/layout/AmbientGlow";
import PageTransition from "@/components/motion/PageTransition";

export const instant = false;

export default async function IncubeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;

  // On récupère le profil (pour la semaine) et le projet (pour l'upload)
  const { data: profile } = await supabase.from("profiles").select("status, first_name, created_at").eq("id", currentUserId).single();
  const { data: project } = await supabase.from("projects").select("id").eq("incube_id", currentUserId).single();

  if (profile?.status === "pending") {
    return (
      <div className="min-h-screen bg-[#f4f6fb] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#e7edf3] max-w-md w-full text-center">
          <div className="w-16 h-16 bg-[#e6f2f1] text-[#087f71] rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert size={32} />
          </div>
          <h1 className="text-xl font-bold text-[#081e2c] mb-2">Compte en cours d’analyse</h1>
          <p className="text-sm text-[#758396]">Votre profil est actuellement en cours de vérification. Vous serez notifié dès son activation.</p>
        </div>
      </div>
    );
  }

  const firstName = profile?.first_name || "Incubé";
  const createdAt = profile?.created_at || new Date().toISOString();
  const projectId = project?.id || null;

  return (
    <MobileNavProvider>
      <div className="pf-canvas relative flex h-dvh overflow-hidden font-sans">
        <AmbientGlow />
        <div className="hidden w-64 shrink-0 md:block" aria-hidden="true" />
        <IncubeSidebar />
        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <IncubeHeader firstName={firstName} createdAt={createdAt} projectId={projectId} userId={currentUserId} />
          <main className="pf-scroll relative flex-1 overflow-y-auto p-4 pb-14 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-7xl">
              <Suspense fallback={<PageFallback />}>
                <PageTransition>{children}</PageTransition>
              </Suspense>
            </div>
          </main>
        </div>
      </div>
    </MobileNavProvider>
  );
}

function PageFallback() {
  return (
    <div className="animate-pulse space-y-3" aria-hidden="true">
      <div className="h-8 w-64 max-w-full rounded-lg bg-[#e7edf3]" />
      <div className="h-4 w-96 max-w-full rounded-md bg-[#e7edf3]/80" />
    </div>
  );
}