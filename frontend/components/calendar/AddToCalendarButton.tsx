"use client";

import { CalendarPlus, ExternalLink } from "lucide-react";
import {
  buildGoogleCalendarUrl,
  downloadIcsEvent,
  type CalendarEventInput,
} from "@/lib/calendar";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * Confirmed-session shortcut: downloads a .ics file and exposes a direct
 * Google Calendar template link. Click bubbling is isolated so it can live
 * inside clickable agenda cards.
 */
export default function AddToCalendarButton({
  event,
  className = "",
  compact = false,
}: {
  event: CalendarEventInput;
  className?: string;
  compact?: boolean;
}) {
  const toast = useToast();

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={(clickEvent) => {
          clickEvent.stopPropagation();
          downloadIcsEvent(event);
          toast.success("Événement téléchargé : ouvrez le fichier .ics pour l’ajouter à votre agenda.");
        }}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-[#081e2c] font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#172538] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 ${
          compact ? "px-2 py-1.5 text-[10px]" : "px-2.5 py-1.5 text-[11px]"
        }`}
      >
        <CalendarPlus size={13} aria-hidden="true" />
        Ajouter à mon agenda
      </button>
      <a
        href={buildGoogleCalendarUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
        title="Ajouter à Google Calendar"
        aria-label="Ajouter à Google Calendar"
        className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-[#e7edf3] bg-white text-[#758396] transition-all duration-150 hover:border-[#087f71] hover:text-[#087f71] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
      >
        <ExternalLink size={13} aria-hidden="true" />
      </a>
    </span>
  );
}
