"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Search, Bell, ShieldCheck, ArrowRight, Menu } from "lucide-react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useMobileNav } from "@/components/layout/MobileNavContext";
import CommandPalette, { usePaletteHotkey, type PaletteItem } from "@/components/ui/CommandPalette";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { ADMIN_NAV } from "@/lib/navigation";

type AdminNotif = {
  id: string;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
  kind?: string;
};

export default function AdminHeader({ 
  adminName, 
  adminId 
}: { 
  adminName: string; 
  adminId: string; 
}) {
  const pathname = usePathname();
  const pathSegments = pathname.split('/').filter(Boolean);
  const currentPage = pathSegments.length > 1 ? pathSegments[pathSegments.length - 1] : "Tour de contrôle";

  const [notifications, setNotifications] = useState<AdminNotif[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Mobile drawer & Cmd+K spotlight
  const { openNav } = useMobileNav();
  const [paletteOpen, setPaletteOpen] = useState(false);
  function openPalette() {
    setPaletteOpen(true);
  }
  usePaletteHotkey(openPalette);
  const paletteItems: PaletteItem[] = ADMIN_NAV.map((link) => ({
    id: link.href,
    label: link.name,
    description: "Accéder au module",
    icon: link.icon,
    href: link.href,
    keywords: link.keywords,
  }));

  useEffect(() => {
    if (!adminId) return;

    const refreshUnreadCount = async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", adminId)
        .is("read_at", null);
      if (!error && typeof count === "number") setUnreadCount(count);
    };

    void (async () => {
      const [listResult, countResult] = await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", adminId)
          .order("created_at", { ascending: false })
          .limit(6),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", adminId)
          .is("read_at", null),
      ]);
      if (!listResult.error && listResult.data) setNotifications(listResult.data);
      if (!countResult.error && typeof countResult.count === "number") setUnreadCount(countResult.count);
    })();

    const channel = supabase
      .channel(`admin-header-notifs-${adminId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${adminId}` },
        (payload) => {
          const inserted = payload.new as AdminNotif;
          setNotifications((prev) =>
            (prev.some((n) => n.id === inserted.id) ? prev : [inserted, ...prev].slice(0, 6)),
          );
          if (!inserted.read_at) setUnreadCount((prev) => prev + 1);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${adminId}` },
        (payload) => {
          const updated = payload.new as AdminNotif;
          setNotifications((prev) => prev.map((n) => (n.id === updated.id ? { ...n, ...updated } : n)));
          void refreshUnreadCount();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "notifications", filter: `user_id=eq.${adminId}` },
        (payload) => {
          const removed = payload.old as Partial<AdminNotif>;
          if (removed.id) setNotifications((prev) => prev.filter((n) => n.id !== removed.id));
          void refreshUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [adminId]);

  const markAllAsRead = async () => {
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    setUnreadCount(0);
    const { error } = await supabase.rpc("mark_all_notifications_read");
    if (error) {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", adminId)
        .is("read_at", null);
      if (typeof count === "number") setUnreadCount(count);
    }
  };

  return (
    <>
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-[#e7edf3] bg-white/75 px-4 backdrop-blur-xl sm:px-6 md:h-20 lg:px-8">

      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={openNav}
          aria-label="Ouvrir le menu de navigation"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e7edf3] bg-white text-[#081e2c] shadow-sm transition-all duration-150 hover:border-[#087f71]/40 hover:bg-[#f4f6fb] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 md:hidden"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <span className="hidden text-[#758396] lg:inline">PathForge</span>
          <span className="hidden text-[#e7edf3] lg:inline">/</span>
          <span className="text-[#758396]">Admin</span>
          <span className="text-[#e7edf3]">/</span>
          <span className="truncate text-[#081e2c] capitalize">{currentPage.replace(/-/g, ' ')}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:gap-3.5">
        <button
          type="button"
          onClick={openPalette}
          aria-label="Rechercher (Ctrl+K)"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 lg:hidden"
        >
          <Search size={19} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={openPalette}
          className="hidden h-10 w-64 items-center gap-2 rounded-xl border border-[#e7edf3] bg-[#f4f6fb] px-3 text-xs font-medium text-[#758396] transition-all duration-200 hover:border-[#087f71]/40 hover:bg-white lg:flex"
        >
          <Search size={15} aria-hidden="true" />
          <span className="flex-1 text-left">Rechercher sur la plateforme…</span>
          <kbd className="rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#758396]">Ctrl K</kbd>
        </button>

        <InstallAppButton />

        {/* Cloche interactive */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            aria-label={`Alertes admin${unreadCount > 0 ? ` (${unreadCount} non lues)` : ""}`}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-[#758396] transition-all duration-200 hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="pf-live-dot absolute right-1.5 top-1.5 min-w-[17px] rounded-full border-2 border-white bg-red-500 px-1 text-[9px] font-bold leading-[13px] text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
          {isNotifOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="absolute right-0 z-50 mt-3 w-[min(22rem,calc(100vw-1.5rem))] origin-top-right overflow-hidden rounded-2xl border border-[#e7edf3] bg-white shadow-2xl"
            >
              <div className="p-4 border-b border-[#e7edf3] bg-[#f4f6fb] flex items-center justify-between">
                <span className="text-xs font-bold text-[#081e2c] uppercase tracking-wider">
                  Alertes Admin {unreadCount > 0 && `(${unreadCount})`}
                </span>
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead}
                    className="text-[10px] font-bold text-[#087f71] hover:underline"
                  >
                    Tout marquer lu
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-[#e7edf3]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#758396]">
                    Aucune alerte pour l’instant.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`p-3.5 hover:bg-[#f4f6fb] transition-colors ${!notif.read_at ? 'bg-orange-50/40' : ''}`}
                    >
                      <p className="text-xs font-bold text-[#081e2c]">{notif.title}</p>
                      <p className="text-[11px] text-[#758396] mt-0.5 leading-relaxed">{notif.body}</p>
                      <span className="text-[9px] text-[#758396] font-medium mt-1 block">
                        {new Date(notif.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2.5 border-t border-[#e7edf3] text-center bg-[#f4f6fb]">
                <Link 
                  href="/admin/notifications" 
                  prefetch
                  onClick={() => setIsNotifOpen(false)}
                  className="group inline-flex items-center gap-1 text-xs font-bold text-[#087f71] hover:text-[#066459] transition-colors"
                >
                  Ouvrir le centre de notifications
                  <ArrowRight size={12} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>

        <div className="hidden items-center gap-3 border-l border-[#e7edf3] pl-4 sm:flex">
          <div className="text-right hidden lg:block">
            <p className="text-sm font-semibold text-[#081e2c]">{adminName}</p>
            <p className="text-[10px] text-[#087f71] font-bold uppercase tracking-wider flex items-center gap-1 justify-end">
              <ShieldCheck size={12} /> Gestion Système
            </p>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#081e2c] flex items-center justify-center text-white font-bold text-xs shadow-sm ring-2 ring-white">
            {adminName.slice(0, 2).toUpperCase()}
          </div>
        </div>
      </div>

    </header>
    <CommandPalette
      open={paletteOpen}
      onClose={() => setPaletteOpen(false)}
      items={paletteItems}
      placeholder="Rechercher un module, une action…"
    />
    </>
  );
}