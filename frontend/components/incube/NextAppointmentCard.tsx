"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { APPOINTMENT_STATUS } from "@/lib/constants";

export type NextAppointment = {
  id: string;
  date_time: string;
  meet_link: string | null;
};

type AppointmentRow = NextAppointment & {
  incube_id: string | null;
  status: string | null;
};

/**
 * Carte "Prochain RDV Mentor" du tableau de bord incubé.
 * Seule une session confirmée (`accepted`) et future est affichée ; les mises à
 * jour du mentor (acceptation, refus, lien visio) sont propagées en temps réel.
 */
export default function NextAppointmentCard({
  userId,
  initialAppointment,
}: {
  userId: string;
  initialAppointment: NextAppointment | null;
}) {
  const [appointment, setAppointment] = useState<NextAppointment | null>(initialAppointment);
  const [lastInitial, setLastInitial] = useState<NextAppointment | null>(initialAppointment);

  if (initialAppointment !== lastInitial) {
    setLastInitial(initialAppointment);
    setAppointment(initialAppointment);
  }

  useEffect(() => {
    if (!userId) return;

    const isConfirmedFuture = (row: AppointmentRow) =>
      row.status === APPOINTMENT_STATUS.ACCEPTED
      && new Date(row.date_time).getTime() >= Date.now();

    const channel = supabase
      .channel(`incube-next-rdv-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments", filter: `incube_id=eq.${userId}` },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const removed = payload.old as Partial<AppointmentRow>;
            if (removed.id) {
              setAppointment((current) => (current && current.id === removed.id ? null : current));
            }
            return;
          }

          const row = payload.new as AppointmentRow;
          setAppointment((current) => {
            if (!isConfirmedFuture(row)) {
              return current && current.id === row.id ? null : current;
            }

            const candidate: NextAppointment = {
              id: row.id,
              date_time: row.date_time,
              meet_link: row.meet_link,
            };

            if (!current || current.id === candidate.id) return candidate;
            return new Date(candidate.date_time).getTime() < new Date(current.date_time).getTime()
              ? candidate
              : current;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const dateLabel = appointment
    ? new Date(appointment.date_time).toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "Aucun rendez-vous";
  const timeLabel = appointment
    ? new Date(appointment.date_time).toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="pf-card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#172538] bg-gradient-to-br from-[#061b28] via-[#081e2c] to-[#0a3142] p-6 shadow-md">
      <div className="absolute -right-6 -bottom-6 opacity-5 pointer-events-none">
        <Calendar size={120} color="white" />
      </div>
      <div>
        <div className="w-10 h-10 rounded-xl bg-[#172538] text-white flex items-center justify-center mb-4 relative z-10">
          <Clock size={20} />
        </div>
        <h2 className="text-xs font-bold text-[#758396] uppercase tracking-wider mb-1 relative z-10">
          Prochain RDV Mentor
        </h2>
        <p className="text-lg font-bold text-white relative z-10 capitalize">
          {dateLabel}
          {timeLabel ? ` · ${timeLabel}` : ""}
        </p>
      </div>
      {appointment && (
        appointment.meet_link ? (
          <a
            href={appointment.meet_link}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full mt-4 bg-[#087f71] hover:bg-[#066459] text-white text-sm font-semibold py-2.5 rounded-xl transition-all duration-200 active:scale-[0.98] relative z-10 shadow-sm flex items-center justify-center gap-2"
          >
            Rejoindre la session
          </a>
        ) : (
          <span className="w-full mt-4 bg-[#172538] text-white/70 text-sm font-semibold py-2.5 rounded-xl relative z-10 flex items-center justify-center gap-2 cursor-not-allowed">
            Lien Meet en attente
          </span>
        )
      )}
    </div>
  );
}
