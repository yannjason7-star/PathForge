"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Plus, UploadCloud, X, FileText, ShieldAlert, Menu, Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { buildStorageFileName } from "@/lib/utils";
import { DELIVERABLE_STATUS } from "@/lib/constants";
import { useToast } from "@/components/ui/ToastProvider";
import { useMobileNav } from "@/components/layout/MobileNavContext";
import CommandPalette, { usePaletteHotkey, type PaletteItem } from "@/components/ui/CommandPalette";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { INCUBE_NAV } from "@/lib/navigation";

type NotificationItem = { id: string; title: string; body: string; read_at: string | null; created_at: string; kind?: string };

export default function IncubeHeader({ 
  firstName, 
  createdAt, 
  projectId,
  userId 
}: { 
  firstName: string; 
  createdAt: string; 
  projectId: string | null;
  userId?: string;
}) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const pathSegments = pathname.split('/').filter(Boolean);
  const currentPage = pathSegments.length > 1 ? pathSegments[pathSegments.length - 1] : "Vue d'ensemble";

  // Calcul dynamique de la semaine d'incubation
  const diffTime = Math.abs(new Date().getTime() - new Date(createdAt).getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const weekNumber = Math.ceil(diffDays / 7) || 1;

  // États du Modal d'upload
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Mobile drawer, toast notifications & Cmd+K spotlight
  const toast = useToast();
  const { openNav } = useMobileNav();
  const [paletteOpen, setPaletteOpen] = useState(false);
  function openPalette() {
    setPaletteOpen(true);
  }
  usePaletteHotkey(openPalette);
  const paletteItems: PaletteItem[] = [
    ...INCUBE_NAV.map((link) => ({
      id: link.href,
      label: link.name,
      description: "Aller à cet espace",
      icon: link.icon,
      href: link.href,
      keywords: link.keywords,
    })),
    {
      id: "action-upload",
      label: "Soumettre un livrable",
      description: "Envoyer un document PDF à votre mentor",
      icon: UploadCloud,
      onAction: () => setIsModalOpen(true),
      keywords: "upload fichier pdf livrable dépôt",
    },
  ];
  // Récupération et écoute en temps réel des notifications
  useEffect(() => {
    if (!userId) return;

    const refreshUnreadCount = async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      if (!error && typeof count === "number") setUnreadCount(count);
    };

    void (async () => {
      const [listResult, countResult] = await Promise.all([
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId)
          .is("read_at", null),
      ]);
      if (!listResult.error && listResult.data) setNotifications(listResult.data);
      if (!countResult.error && typeof countResult.count === "number") setUnreadCount(countResult.count);
    })();

    // Écoute en direct : nouvelles alertes + accusés de lecture / suppressions
    const channel = supabase
      .channel(`header-notifications-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const inserted = payload.new as NotificationItem;
          setNotifications((prev) =>
            (prev.some((n) => n.id === inserted.id) ? prev : [inserted, ...prev].slice(0, 10)),
          );
          if (!inserted.read_at) setUnreadCount((prev) => prev + 1);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const updated = payload.new as NotificationItem;
          setNotifications((prev) => prev.map((n) => (n.id === updated.id ? { ...n, ...updated } : n)));
          void refreshUnreadCount();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          const removed = payload.old as Partial<NotificationItem>;
          if (removed.id) setNotifications((prev) => prev.filter((n) => n.id !== removed.id));
          void refreshUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const markAllAsRead = async () => {
    if (!userId) return;
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? now })));
    setUnreadCount(0);
    const { error } = await supabase.rpc("mark_all_notifications_read");
    if (error) {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      if (typeof count === "number") setUnreadCount(count);
    }
  };

  const handleUpload = async () => {
    if (!file || !projectId) return;
    setIsUploading(true);
    try {
      const fileName = buildStorageFileName(file.name);
      const { error: uploadError } = await supabase.storage.from('deliverables').upload(`${projectId}/${fileName}`, file);
      if (uploadError) throw uploadError;

      const { data: publicUrl } = supabase.storage.from('deliverables').getPublicUrl(`${projectId}/${fileName}`);
      await supabase.from('deliverables').insert({
        project_id: projectId, file_url: publicUrl.publicUrl, status: DELIVERABLE_STATUS.EN_ATTENTE
      });

      setFile(null);
      setIsModalOpen(false);
      router.refresh();
      toast.success("Livrable envoyé avec succès à votre mentor !");
    } catch (error) {
      console.error(error);
      toast.error("Erreur lors de l’envoi du livrable.");
    } finally {
      setIsUploading(false);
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
            <span className="hidden text-[#758396] sm:inline">PathForge</span>
            <span className="hidden text-[#e7edf3] sm:inline">/</span>
            <span className="truncate text-[#081e2c] capitalize">{currentPage.replace(/-/g, ' ')}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:gap-3.5">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#e7edf3] bg-[#f4f6fb] px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#758396] lg:flex">
            <span className="pf-live-dot h-1.5 w-1.5 rounded-full bg-[#c5a059]" aria-hidden="true" />
            SEMAINE {weekNumber}
          </div>

          <button
            type="button"
            onClick={openPalette}
            aria-label="Rechercher (Ctrl+K)"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 md:hidden"
          >
            <Search size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={openPalette}
            className="hidden h-10 w-52 items-center gap-2 rounded-xl border border-[#e7edf3] bg-[#f4f6fb] px-3 text-xs font-medium text-[#758396] transition-all duration-200 hover:border-[#087f71]/40 hover:bg-white md:flex xl:w-64"
          >
            <Search size={15} aria-hidden="true" />
            <span className="flex-1 text-left">Rechercher…</span>
            <kbd className="rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#758396]">Ctrl K</kbd>
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            aria-label="Soumettre un livrable"
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-[#087f71] px-3 text-sm font-semibold text-white shadow-sm shadow-[#087f71]/25 transition-all duration-200 hover:bg-[#066459] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 sm:px-4"
          >
            <Plus size={17} aria-hidden="true" /><span className="hidden sm:inline">Nouveau Livrable</span>
          </button>

          <InstallAppButton />

         {/* Cloche avec Centre d'Alertes Déroulant */}
          <div className="relative">
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} non lues)` : ""}`}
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
                    Notifications {unreadCount > 0 && `(${unreadCount})`}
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
                      Aucune notification pour le moment.
                    </div>
                  ) : (
                    notifications.map((notif) => (
              <div 
                        key={notif.id} 
                        className={`p-3.5 hover:bg-[#f4f6fb] transition-colors ${!notif.read_at ? 'bg-emerald-50/40' : ''}`}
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
                    href="/incube/notifications"
                    prefetch
                    onClick={() => setIsNotifOpen(false)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#087f71] hover:text-[#066459] transition-colors"
                  >
                    Ouvrir le centre de notifications
                  </Link>
                </div>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          <div className="ml-0.5 hidden items-center gap-3 border-l border-[#e7edf3] pl-3 sm:flex sm:pl-4">
            <div className="text-right hidden lg:block">
              <p className="text-sm font-semibold text-[#081e2c]">{firstName}</p>
              <p className="text-[10px] text-[#087f71] font-bold uppercase tracking-wider">Incubé</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e6f2f1] text-sm font-bold text-[#087f71] ring-2 ring-white">
              {firstName.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </header>

      {/* MODAL GLOBAL D'UPLOAD */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#081e2c]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-[#081e2c]">Soumettre un livrable</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-[#758396] hover:text-[#081e2c] transition-colors p-1 rounded-lg hover:bg-[#f4f6fb] active:scale-95" aria-label="Fermer"><X size={20} /></button>
            </div>
            {!projectId ? (
              <p className="flex items-start gap-2 text-sm text-orange-700 bg-orange-50 border border-orange-100 p-3 rounded-lg font-medium">
                <ShieldAlert size={16} className="mt-0.5 shrink-0" />
                <span>Vous devez avoir un projet actif pour uploader un document.</span>
              </p>
            ) : (
              <div className="space-y-4">
                <div className="border-2 border-dashed border-[#e7edf3] rounded-xl p-8 text-center bg-[#f4f6fb]">
                  <UploadCloud size={32} className="mx-auto text-[#087f71] mb-2" />
                  <input type="file" id="modal-upload" accept=".pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                  <label htmlFor="modal-upload" className="cursor-pointer bg-white border border-[#e7edf3] text-[#081e2c] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#f4f6fb]">Parcourir</label>
                </div>
                {file && <div className="flex items-center gap-2 p-2 bg-[#e6f2f1] rounded text-sm text-[#087f71] font-semibold"><FileText size={16}/> {file.name}</div>}
                <button onClick={handleUpload} disabled={!file || isUploading} className="w-full bg-[#081e2c] hover:bg-[#172538] text-white py-3 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100">
                  {isUploading ? "Envoi en cours..." : "Soumettre au mentor"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={paletteItems}
        placeholder="Rechercher un module, une action…"
      />
    </>
  );
}