import { connection } from "next/server";
import MentoratClient, { Appointment, Mentor, AvailabilityRow } from "@/components/incube/MentoratClient";
import { requireUser } from "@/lib/auth/server";

export const instant = false;

export default async function MentoratPage() {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;

  // 1. Identification du projet et du mentor assigné
  const { data: project } = await supabase
    .from("projects")
    .select("mentor_id")
    .eq("incube_id", currentUserId)
    .maybeSingle();

  let mentor: Mentor | null = null;
  let appointments: Appointment[] = [];
  let bookedSlots: string[] = [];
  let availabilities: AvailabilityRow[] = [];

  if (project?.mentor_id) {
    const [mentorRes, myAptsRes, bookedRes, availRes] = await Promise.all([
      // Profil mentor
      supabase.from("profiles").select("id, first_name, last_name, email").eq("id", project.mentor_id).maybeSingle(),
      // Mes RDV à moi
      supabase.from("appointments").select("*").eq("incube_id", currentUserId).order("date_time", { ascending: false }),
      // Créneaux déjà pris par n'importe quel incubé (RPC security definer, sans fuite de données)
      supabase.rpc("get_mentor_booked_slots", { p_mentor_id: project.mentor_id }),
      // Plages récurrentes configurées par le mentor
      supabase.from("mentor_availability").select("*").eq("mentor_id", project.mentor_id).eq("is_active", true)
    ]);

    if (!mentorRes.error && mentorRes.data) mentor = mentorRes.data as Mentor;
    if (!myAptsRes.error && myAptsRes.data) appointments = myAptsRes.data as Appointment[];
    if (!bookedRes.error && bookedRes.data) bookedSlots = bookedRes.data.map((row) => row.date_time);
    if (!availRes.error && availRes.data) availabilities = availRes.data as AvailabilityRow[];
  }

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="text-3xl font-bold text-[#081e2c] mb-1">Mentorat & Suivi</h1>
        <p className="text-[#758396] text-sm font-medium">
          Réservez un créneau selon les disponibilités réelles de votre mentor et suivez vos comptes-rendus de séance.
        </p>
      </div>

      <MentoratClient 
        mentor={mentor} 
        initialAppointments={appointments} 
        initialBookedSlots={bookedSlots}
        initialAvailabilities={availabilities}
        incubeId={currentUserId} 
      />
    </div>
  );
}