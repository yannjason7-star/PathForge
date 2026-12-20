"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, CornerDownLeft, Search, X, type LucideIcon } from "lucide-react";
import Portal from "@/components/ui/Portal";

export type PaletteItem = {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  href?: string;
  keywords?: string;
  onAction?: () => void;
};

/** Global Cmd+K / Ctrl+K shortcut. */
export function usePaletteHotkey(onOpen: () => void) {
  const onOpenRef = useRef(onOpen);

  useEffect(() => {
    onOpenRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenRef.current();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);
}

/**
 * Spotlight command palette for instant navigation across modules
 * (Cmd/Ctrl+K). Rendered in a body portal above sticky blurred headers.
 */
export default function CommandPalette({
  open,
  onClose,
  items,
  placeholder = "Rechercher un module, une action…",
}: {
  open: boolean;
  onClose: () => void;
  items: PaletteItem[];
  placeholder?: string;
}) {
  return (
    <Portal>
      <AnimatePresence>
        {open ? (
          <PaletteDialog
            key="pf-palette"
            items={items}
            placeholder={placeholder}
            onClose={onClose}
          />
        ) : null}
      </AnimatePresence>
    </Portal>
  );
}

function PaletteDialog({
  items,
  placeholder,
  onClose,
}: {
  items: PaletteItem[];
  placeholder: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) => {
      const haystack = `${item.label} ${item.description ?? ""} ${item.keywords ?? ""}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [items, query]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const select = (item: PaletteItem | undefined) => {
    if (!item) return;
    onClose();
    if (item.onAction) {
      item.onAction();
    } else if (item.href) {
      router.push(item.href);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-[105] flex items-start justify-center bg-[#081e2c]/55 px-4 pt-[10vh] backdrop-blur-md sm:pt-[14vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Recherche rapide"
        initial={{ opacity: 0, scale: 0.96, y: -14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -10 }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-[0_40px_90px_-30px_rgba(8,30,44,0.55)] backdrop-blur-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#e7edf3] px-5 py-4">
          <Search size={18} className="shrink-0 text-[#087f71]" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex((index) =>
                  filtered.length === 0 ? 0 : (index + 1) % filtered.length,
                );
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) =>
                  filtered.length === 0
                    ? 0
                    : (index - 1 + filtered.length) % filtered.length,
                );
              } else if (event.key === "Enter") {
                event.preventDefault();
                select(filtered[activeIndex]);
              } else if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              }
            }}
            placeholder={placeholder}
            aria-label="Rechercher"
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#081e2c] outline-none placeholder:text-[#9aa7b6]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="rounded-lg p-1.5 text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="pf-scroll max-h-[min(58vh,420px)] overflow-y-auto p-2.5">
          <p className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa7b6]">
            Accès rapide
          </p>
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-sm font-semibold text-[#081e2c]">Aucun résultat</p>
              <p className="mt-1 text-xs font-medium text-[#758396]">
                Essayez un autre mot-clé (formations, mentorat, devis…).
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, index) => {
                const Icon = item.icon;
                const isActive = index === activeIndex;
                return (
                  <button
                    key={item.id}
                    ref={isActive ? activeRef : null}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => select(item)}
                    className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150 ${
                      isActive ? "bg-[#081e2c] text-white shadow-sm" : "text-[#081e2c] hover:bg-[#f4f6fb]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isActive ? "bg-white/10 text-[#3fd0b8]" : "bg-[#f4f6fb] text-[#087f71]"
                      }`}
                    >
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">{item.label}</span>
                      {item.description ? (
                        <span
                          className={`block truncate text-[11px] font-medium ${
                            isActive ? "text-white/65" : "text-[#758396]"
                          }`}
                        >
                          {item.description}
                        </span>
                      ) : null}
                    </span>
                    {isActive ? (
                      <CornerDownLeft size={14} className="shrink-0 text-white/60" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#e7edf3] bg-[#f8fafc] px-4 py-2.5 text-[10px] font-semibold text-[#758396]">
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex items-center rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 font-bold"><ArrowUp size={10} aria-hidden="true" /></kbd>
            <kbd className="inline-flex items-center rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 font-bold"><ArrowDown size={10} aria-hidden="true" /></kbd>
            naviguer
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex items-center rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 font-bold"><CornerDownLeft size={10} aria-hidden="true" /></kbd>
            ouvrir
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md border border-[#e7edf3] bg-white px-1.5 py-0.5 font-bold">esc</kbd>
            fermer
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}
