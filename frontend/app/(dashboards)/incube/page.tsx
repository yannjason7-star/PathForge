import { connection } from "next/server";
import { APPOINTMENT_STATUS } from "@/lib/constants";
import { Target, CheckCircle, BookOpen, ChevronRight, Video } from "lucide-react";
import ChecklistWidget from "@/components/incube/ChecklistWidget";
import NextAppointmentCard from "@/components/incube/NextAppointmentCard";
import Link from "next/link";
import { requireUser } from "@/lib/auth/server";

export const instant = false;

export default async function IncubeDashboard() {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;
  const now = new Date().toISOString();

  // Exécution stricte en parallèle (zéro attente en cascade)
  const [
    profileRes, 
    projectRes, 
    appointmentsRes, 
    tasksRes, 
    totalFormationsRes, 
    completedProgressionsRes
  ] = await Promise.all([
    supabase.from("profiles").select("first_name").eq("id", currentUserId).single(),
    supabase.from("projects").select("id, title, status").eq("incube_id", currentUserId).single(),
    supabase.from("appointments").select("*").eq("incube_id", currentUserId).eq("status", APPOINTMENT_STATUS.ACCEPTED).gte("date_time", now).order("date_time", { ascending: true }).limit(1),
    supabase.from("tasks").select("*").eq("incube_id", currentUserId).order("created_at", { ascending: true }),
    supabase.from("formations").select("*", { count: 'exact', head: true }),
    supabase.from("progressions").select("*", { count: 'exact', head: true }).eq("user_id", currentUserId).eq("is_completed", true)
  ]);

  const firstName = profileRes.data?.first_name || "Incubé";
  const projectTitle = projectRes.data?.title || "En attente de définition";
  const projectStatus = projectRes.data?.status || "Non démarré";
  
  const nextRdv = appointmentsRes.data && appointmentsRes.data.length > 0 ? appointmentsRes.data[0] : null;
  const totalF = totalFormationsRes.count || 0;
  const compP = completedProgressionsRes.count || 0;
  const progressPercentage = totalF > 0 ? Math.round((compP / totalF) * 100) : 0;

  return (
    <div className="pf-stagger space-y-8 pb-10">
      <div>
        <h1 className="text-3xl font-bold text-[#081e2c] mb-2">Bonjour {firstName}</h1>
        <p className="text-[#758396] text-sm font-medium">Voici un résumé de votre avancement et vos prochaines étapes clés.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="pf-card flex flex-col justify-between rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4f6fb] text-[#081e2c]"><Target size={20} /></div>
            <h2 className="text-xs font-bold text-[#758396] uppercase tracking-wider mb-1">Projet & Formations</h2>
            <p className="text-lg font-bold text-[#081e2c] truncate mb-1">{projectTitle}</p>
            <div className="inline-block px-2 py-1 bg-[#e7edf3] text-[#172538] text-[10px] font-bold rounded uppercase tracking-wider mb-4">{projectStatus}</div>
          </div>
          <div>
            <div className="flex justify-between text-xs font-medium text-[#758396] mb-2">
              <span>Progression du parcours</span><span className="text-[#081e2c] font-bold">{progressPercentage}%</span>
            </div>
            <div className="w-full bg-[#f4f6fb] rounded-full h-1.5">
              <div className="bg-[#c5a059] h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercentage}%` }}></div>
            </div>
          </div>
        </div>

        <div className="pf-card flex flex-col justify-between rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm">
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f2f1] text-[#087f71]"><CheckCircle size={20} /></div>
            <h2 className="text-xs font-bold text-[#758396] uppercase tracking-wider mb-1">Action Requise</h2>
            <p className="text-lg font-bold text-[#081e2c] mb-2">Espace de suivi</p>
            <p className="text-sm font-medium text-[#758396]">Consultez l’état de vos livrables en un clic.</p>
          </div>
          <Link href="/incube/projet" className="w-full mt-4 bg-[#f4f6fb] hover:bg-[#e7edf3] text-[#081e2c] text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 active:scale-[0.98] flex justify-center items-center gap-2">
            Gérer mes documents <ChevronRight size={16} />
          </Link>
        </div>

        <NextAppointmentCard
          userId={currentUserId}
          initialAppointment={nextRdv ? {
            id: nextRdv.id,
            date_time: nextRdv.date_time,
            meet_link: nextRdv.meet_link,
          } : null}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChecklistWidget initialTasks={tasksRes.data || []} />
        <Link href="/incube/formations" className="pf-card group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#e7edf3] bg-white p-6 shadow-sm hover:border-[#087f71]">
          <div>
            <div className="flex items-center gap-2 mb-6">
              <BookOpen size={20} className="text-[#c5a059]" />
              <h2 className="text-sm font-bold text-[#758396] uppercase tracking-wider">Reprendre la formation</h2>
            </div>
            <div className="aspect-video w-full bg-[#081e2c] rounded-xl mb-4 relative overflow-hidden flex items-center justify-center">
              <div className="absolute inset-0 bg-[#172538] opacity-50 group-hover:opacity-40 transition-opacity"></div>
              <div className="w-12 h-12 rounded-full bg-[#087f71] flex items-center justify-center relative z-10 shadow-lg group-hover:scale-110 transition-transform">
                <Video size={20} className="text-white ml-1" />
              </div>
            </div>
            <p className="text-lg font-bold text-[#081e2c] group-hover:text-[#087f71] transition-colors">Accéder aux modules vidéos</p>
          </div>
        </Link>
      </div>
    </div>
  );
}