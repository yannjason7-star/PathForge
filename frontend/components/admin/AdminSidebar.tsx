"use client";

import AppSidebar from "@/components/ui/AppSidebar";
import { ADMIN_NAV } from "@/lib/navigation";

export default function AdminSidebar() {
  return (
    <AppSidebar
      id="admin"
      links={ADMIN_NAV}
      eyebrow="Administration"
      brandVariant="admin"
      badge={{ label: "Super Admin" }}
    />
  );
}