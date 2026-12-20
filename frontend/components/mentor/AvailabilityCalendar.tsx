"use client";

import { Fragment, useMemo } from "react";
import { Check, Clock, Plus } from "lucide-react";
import type { Appointment, Availability } from "@/lib/mentor-api";

export type CalendarAppointment = Appointment & { menteeName: string };

const DAYS: { dow: number; label: string }[] = [
  { dow: 1, label: "Lundi" },
  { dow: 2, label: "Mardi" },
  { dow: 3, label: "Mercredi" },
  { dow: 4, label: "Jeudi" },
  { dow: 5, label: "Vendredi" },
];

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map((part) => Number(part));
  return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0);
}

function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function findAvailabilityForHour(
  availability: Availability[],
  dayOfWeek: number,
  hour: number,
): Availability | undefined {
  const hourStart = hour * 60;
  return availability.find(
    (item) =>
      item.is_active &&
      item.day_of_week === dayOfWeek &&
      toMinutes(item.start_time) <= hourStart &&
      toMinutes(item.end_time) >= hourStart + 60,
  );
}

function getZonedDayAndHour(dateTime: string, timeZone: string): { day: number; hour: number } | null {
  const date = new Date(dateTime);
  if (Number.isNaN(date.getTime())) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const weekday = parts.find((part) => part.type === "weekday")?.value ?? "";
    const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "");
    const day = WEEKDAY_INDEX[weekday];
    if (day === undefined || !Number.isFinite(hour)) return null;
    return { day, hour: hour % 24 };
  } catch {
    return { day: date.getDay(), hour: date.getHours() };
  }
}

/**
 * Interactive weekly availability grid (Monday to Friday, 08:00–19:00).
 * - Empty block click: opens a 1-hour availability (adjacent rows merge).
 * - Open block click: closes the hour (splits wider ranges if needed).
 * - Booked blocks display the incubé name; the calendar stays in the
 *   mentor's time zone and never calls Supabase directly.
 */
export default function AvailabilityCalendar({
  availability,
  appointments,
  timeZone,
  busyKey,
  onToggleSlot,
}: {
  availability: Availability[];
  appointments: CalendarAppointment[];
  timeZone: string;
  busyKey: string;
  onToggleSlot: (dayOfWeek: number, hour: number) => void | Promise<void>;
}) {
  const calendarBusy = busyKey.startsWith("calendar-");

  const sessionsByCell = useMemo(() => {
    const map = new Map<string, CalendarAppointment[]>();
    appointments.forEach((appointment) => {
      if (appointment.status !== "pending" && appointment.status !== "accepted") return;
      const slot = getZonedDayAndHour(appointment.date_time, timeZone);
      if (!slot || slot.day < 1 || slot.day > 5 || slot.hour < HOURS[0] || slot.hour > HOURS[HOURS.length - 1]) {
        return;
      }
      const key = `${slot.day}-${slot.hour}`;
      const list = map.get(key) ?? [];
      list.push(appointment);
      map.set(key, list);
    });
    return map;
  }, [appointments, timeZone]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#5f7082]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-md border border-[#087f71]/40 bg-[#e6f2f1]" aria-hidden="true" />
            Disponible
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-md bg-[#081e2c]" aria-hidden="true" />
            Réservé
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-md border border-[#e7edf3] bg-white" aria-hidden="true" />
            Libre
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7edf3] bg-[#f4f6fb] px-2.5 py-1 text-[10px] font-bold text-[#758396]">
          <Clock size={11} aria-hidden="true" /> {timeZone}
        </span>
      </div>

      <div className="pf-scroll overflow-x-auto pb-1">
        <div
          aria-label="Calendrier hebdomadaire des disponibilités"
          className="grid min-w-[620px] grid-cols-[52px_repeat(5,minmax(0,1fr))] gap-1.5"
        >
          <div aria-hidden="true" />
          {DAYS.map((day) => (
            <div
              key={day.dow}
              className="rounded-xl border border-[#e7edf3] bg-[#f4f6fb] px-2 py-2 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-[#758396]"
            >
              {day.label}
            </div>
          ))}

          {HOURS.map((hour) => (
            <Fragment key={hour}>
              <div className="flex items-center justify-end pr-1.5 text-[10px] font-bold text-[#9aa7b6]">
                {formatHour(hour)}
              </div>
              {DAYS.map((day) => {
                const row = findAvailabilityForHour(availability, day.dow, hour);
                const isAvailable = Boolean(row);
                const dayAppointments = sessionsByCell.get(`${day.dow}-${hour}`) ?? [];
                const booked = dayAppointments.length > 0;
                const primary = dayAppointments[0];
                const isBusy = busyKey === `calendar-${day.dow}-${hour}`;

                return (
                  <button
                    key={`${day.dow}-${hour}`}
                    type="button"
                    disabled={calendarBusy}
                    aria-pressed={isAvailable}
                    aria-label={`${day.label} ${formatHour(hour)} — ${
                      booked
                        ? `réservé avec ${primary.menteeName}`
                        : isAvailable
                          ? "disponible, cliquer pour fermer"
                          : "libre, cliquer pour ouvrir"
                    }`}
                    title={
                      booked
                        ? `${primary.menteeName} · ${primary.status === "pending" ? "En attente" : "Confirmé"}`
                        : isAvailable
                          ? "Cliquer pour fermer ce créneau"
                          : "Cliquer pour ouvrir ce créneau"
                    }
                    onClick={() => void onToggleSlot(day.dow, hour)}
                    className={`group relative min-h-[44px] rounded-xl border p-1.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 ${
                      booked
                        ? "border-[#081e2c] bg-[#081e2c] text-white shadow-md shadow-[#081e2c]/15"
                        : isAvailable
                          ? "border-[#087f71]/35 bg-[#e6f2f1] text-[#087f71] hover:border-[#087f71] hover:bg-[#d9eeeb]"
                          : "border-[#e7edf3] bg-white text-[#9aa7b6] hover:border-[#087f71]/40 hover:bg-[#f4f6fb]"
                    } ${calendarBusy ? "cursor-wait" : "active:scale-[0.97]"} ${isBusy ? "opacity-60" : ""}`}
                  >
                    {booked && primary ? (
                      <span className="flex h-full flex-col justify-center gap-0.5">
                        <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-wider text-[#c5a059]">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              primary.status === "pending" ? "bg-[#c5a059] pf-live-dot" : "bg-[#3fd0b8]"
                            }`}
                            aria-hidden="true"
                          />
                          {primary.status === "pending" ? "En attente" : "Confirmé"}
                        </span>
                        <span className="truncate text-[11px] font-bold leading-tight">
                          {primary.menteeName}
                        </span>
                        {dayAppointments.length > 1 ? (
                          <span className="text-[9px] font-semibold text-white/70">
                            +{dayAppointments.length - 1} autre(s)
                          </span>
                        ) : null}
                      </span>
                    ) : isAvailable ? (
                      <span className="flex h-full items-center justify-between gap-1">
                        <span className="text-[10px] font-bold">Ouvert</span>
                        <Check size={12} aria-hidden="true" />
                      </span>
                    ) : (
                      <span className="flex h-full items-center justify-center">
                        <Plus
                          size={14}
                          aria-hidden="true"
                          className="opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-[#8491a0]">
        Cliquez sur un bloc libre pour ouvrir une heure de disponibilité (les plages adjacentes
        sont fusionnées automatiquement). Cliquez sur un bloc ouvert pour le refermer.
      </p>
    </div>
  );
}
