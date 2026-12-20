"use client";

import AppSidebar from "@/components/ui/AppSidebar";
import { INCUBE_NAV } from "@/lib/navigation";

export default function IncubeSidebar() {
  return (
    <AppSidebar
      id="incube"
      links={INCUBE_NAV}
      eyebrow="Espace incubé"
      brandVariant="incube"
      badge={{ label: "Incubateur & Accélérateur" }}
    />
  );
}