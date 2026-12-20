"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ShieldCheck, X, type LucideIcon } from "lucide-react";
import SignOutButton from "@/components/auth/SignOutButton";
import InstallAppButton from "@/components/pwa/InstallAppButton";
import { useMobileNav } from "@/components/layout/MobileNavContext";
import type { NavLink } from "@/lib/navigation";

type AppSidebarProps = {
  id: "incube" | "admin";
  links: NavLink[];
  eyebrow: string;
  brandVariant: "incube" | "admin";
  badge?: { label: string; icon?: LucideIcon };
};

const signOutClass =
  "flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-xs font-semibold text-[#758396] transition-all duration-150 hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 disabled:opacity-60";

const installClass =
  "flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#087f71]/25 bg-[#e6f2f1] px-3 text-xs font-bold text-[#087f71] transition-all duration-150 hover:border-[#087f71]/50 hover:bg-[#d9eeeb] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40";

/**
 * Shared dashboard sidebar: fixed desktop rail with animated active pill and
 * a slide-in off-canvas drawer (< md) with backdrop blur and scroll lock.
 */
export default function AppSidebar({
  id,
  links,
  eyebrow,
  brandVariant,
  badge,
}: AppSidebarProps) {
  const { open, closeNav } = useMobileNav();

  // Lock body scroll + close on Escape while the mobile drawer is open.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeNav();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, closeNav]);

  return (
    <>
      {/* Desktop fixed rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#e7edf3] bg-white/90 backdrop-blur-xl md:flex">
        <div className="px-6 pb-4 pt-6">
          <Brand variant={brandVariant} />
          <div className="mt-5">
            <EyebrowPill variety={id} eyebrow={eyebrow} badge={badge} />
          </div>
        </div>

        <NavList id={id} links={links} variant="desktop" />

        <div className="space-y-2 border-t border-[#e7edf3] p-4">
          <InstallAppButton className={installClass} />
          <SignOutButton className={signOutClass} />
        </div>
      </aside>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {open ? (
          <motion.button
            key="pf-nav-backdrop"
            type="button"
            aria-label="Fermer la navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeNav}
            className="fixed inset-0 z-40 h-full w-full cursor-default bg-[#081e2c]/50 backdrop-blur-md md:hidden"
          />
        ) : null}
      </AnimatePresence>

      {/* Mobile slide-in drawer */}
      <AnimatePresence>
        {open ? (
          <motion.aside
            key="pf-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation mobile"
            initial={{ x: "-105%" }}
            animate={{ x: 0 }}
            exit={{ x: "-105%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,86vw)] flex-col bg-white shadow-[0_0_80px_rgba(8,30,44,0.35)] md:hidden"
          >
            <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
              <Brand variant={brandVariant} />
              <button
                type="button"
                onClick={closeNav}
                aria-label="Fermer le menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e7edf3] bg-white text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 pb-2">
              <EyebrowPill variety={id} eyebrow={eyebrow} badge={badge} />
            </div>

            <NavList id={id} links={links} variant="mobile" onNavigate={closeNav} />

            <div className="pf-safe-bottom space-y-2 border-t border-[#e7edf3] p-4">
              <InstallAppButton className={installClass} />
              <SignOutButton className={signOutClass} />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function Brand({ variant }: { variant: "incube" | "admin" }) {
  return (
    <div className="flex items-center gap-3">
      {variant === "admin" ? (
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#081e2c] text-[#3fd0b8] shadow-lg shadow-[#081e2c]/20">
          <ShieldCheck size={20} aria-hidden="true" />
        </div>
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#087f71] to-[#065f55] text-white shadow-lg shadow-[#087f71]/25">
          <span className="text-sm font-black tracking-tight">PF</span>
        </div>
      )}
      <div className="flex flex-col">
        <span className="text-lg font-bold leading-none tracking-tight text-[#081e2c]">
          PathForge
        </span>
        <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[#758396]">
          Plateforme SaaS
        </span>
      </div>
    </div>
  );
}

function EyebrowPill({
  variety,
  eyebrow,
  badge,
}: {
  variety: "incube" | "admin";
  eyebrow: string;
  badge?: { label: string; icon?: LucideIcon };
}) {
  if (variety === "admin") {
    return (
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa7b6]">
          {eyebrow}
        </p>
        {badge ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#081e2c] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-sm">
            <span className="pf-live-dot h-1.5 w-1.5 rounded-full bg-[#3fd0b8]" aria-hidden="true" />
            {badge.label}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa7b6]">
        {eyebrow}
      </p>
      {badge ? (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#087f71]/15 bg-[#e6f2f1] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#087f71]">
          <span className="pf-live-dot h-1.5 w-1.5 rounded-full bg-[#087f71]" aria-hidden="true" />
          {badge.label}
        </span>
      ) : null}
    </div>
  );
}

function NavList({
  id,
  links,
  variant,
  onNavigate,
}: {
  id: "incube" | "admin";
  links: NavLink[];
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  const list = (
    <nav
      aria-label="Navigation principale"
      className="pf-scroll flex-1 space-y-1 overflow-y-auto px-4 pb-2"
    >
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = pathname === link.href;

        return (
          <Link
            key={link.href}
            href={link.href}
            prefetch
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex min-h-[46px] items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 ${
              isActive
                ? "text-white"
                : "text-[#3c4c60] hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-[0.98]"
            }`}
          >
            {isActive ? (
              variant === "desktop" ? (
                <motion.span
                  layoutId={`pf-${id}-active-pill`}
                  className="absolute inset-0 rounded-2xl bg-[#081e2c] shadow-lg shadow-[#081e2c]/20"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : (
                <span className="absolute inset-0 rounded-2xl bg-[#081e2c] shadow-lg shadow-[#081e2c]/20" />
              )
            ) : null}
            <Icon
              size={18}
              aria-hidden="true"
              className={`relative z-10 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                isActive ? "text-[#3fd0b8]" : "text-[#758396] group-hover:text-[#081e2c]"
              }`}
            />
            <span className="relative z-10">{link.name}</span>
            {isActive ? (
              <span
                aria-hidden="true"
                className="pf-live-dot relative z-10 ml-auto h-1.5 w-1.5 rounded-full bg-[#c5a059]"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  if (variant === "desktop") {
    return <LayoutGroup id={`pf-sidebar-${id}`}>{list}</LayoutGroup>;
  }
  return list;
}
