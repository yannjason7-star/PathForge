import { connection } from "next/server";
import NotificationsClient, { NotificationItem } from "@/components/incube/NotificationsClient";
import { requireUser } from "@/lib/auth/server";

export const instant = false;

export default async function IncubeNotificationsPage() {
  await connection();
  const { supabase, user } = await requireUser();
  const currentUserId = user.id;

  const { data: notifications } = await supabase
    .from("notifications")
    .select("id, title, body, read_at, created_at, kind")
    .eq("user_id", currentUserId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="text-3xl font-bold text-[#081e2c] mb-1">Centre de Notifications</h1>
        <p className="text-[#758396] text-sm font-medium">
          Retrouvez l’historique complet des alertes de votre mentor, des validations de livrables et des sessions.
        </p>
      </div>

      <NotificationsClient 
        initialNotifications={(notifications as NotificationItem[]) || []} 
        userId={currentUserId} 
      />
    </div>
  );
}