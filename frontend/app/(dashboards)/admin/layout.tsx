import { Suspense } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import { requireUser } from "@/lib/auth/server";
import { connection } from "next/server";
import { MobileNavProvider } from "@/components/layout/MobileNavContext";
import AmbientGlow from "@/components/layout/AmbientGlow";
import PageTransition from "@/components/motion/PageTransition";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { supabase, user } = await requireUser();
  const currentAdminId = user.id;

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role")
    .eq("id", currentAdminId)
    .single();

  const adminName = profile ? `${profile.first_name} ${profile.last_name}` : "Jason Admin";

  return (
    <MobileNavProvider>
      <div className="pf-canvas relative flex h-dvh overflow-hidden font-sans">
        <AmbientGlow />
        <div className="hidden w-64 shrink-0 md:block" aria-hidden="true" />
        <AdminSidebar />

        <div className="relative z-10 flex min-w-0 flex-1 flex-col">
          <AdminHeader adminName={adminName} adminId={currentAdminId} />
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