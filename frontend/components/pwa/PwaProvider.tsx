"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { useIsClient } from "@/components/ui/Portal";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type PwaContextValue = {
  canInstall: boolean;
  isInstalled: boolean;
  isIos: boolean;
  install: () => Promise<boolean>;
};

const PwaContext = createContext<PwaContextValue | null>(null);

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa() must be used inside <PwaProvider>.");
  }
  return context;
}

const DISMISS_KEY = "pf.pwa.install.dismissed.v1";

function isStandaloneDisplay(): boolean {
  if (typeof window === "undefined") return false;
  const media = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return media || iosStandalone;
}

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function PwaProvider({ children }: { children: ReactNode }) {
  const isClient = useIsClient();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedEvent, setInstalledEvent] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  // 1. Service worker registration (production only unless explicitly enabled).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ENABLE_PWA_DEV !== "1") {
      return;
    }
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Registration failure must never break the app.
      });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  // 2. Capture the native install prompt & installation events.
  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalledEvent(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return choice.outcome === "accepted";
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Private mode / storage disabled: dismissal still applies for this session.
    }
  }, []);

  const isInstalled = installedEvent || (isClient && isStandaloneDisplay());
  const isIos = isClient && isIosDevice();
  const canInstall = Boolean(deferredPrompt) && !isInstalled;

  const storedDismissed =
    isClient &&
    (() => {
      try {
        return window.localStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        return false;
      }
    })();

  const contextValue = useMemo<PwaContextValue>(
    () => ({ canInstall, isInstalled, isIos, install }),
    [canInstall, isInstalled, isIos, install],
  );

  const bannerVisible =
    isClient && !dismissed && !storedDismissed && !isInstalled && (canInstall || isIos);

  return (
    <PwaContext.Provider value={contextValue}>
      {children}

      <AnimatePresence>
        {bannerVisible ? (
          <motion.aside
            key="pf-install-banner"
            role="dialog"
            aria-label="Installer l’application PathForge"
            initial={{ opacity: 0, y: 28, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="fixed inset-x-3 bottom-20 z-[85] overflow-hidden rounded-2xl border border-white/70 bg-white/90 p-4 shadow-[0_28px_70px_-24px_rgba(8,30,44,0.5)] backdrop-blur-xl md:inset-x-auto md:bottom-5 md:right-5 md:w-[400px]"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-[#087f71]/15 blur-2xl"
            />
            <div className="relative flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#081e2c] text-[#8fe4d6] shadow-sm">
                <Smartphone size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#081e2c]">Installer PathForge</p>
                {canInstall ? (
                  <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#5f7082]">
                    Un accès plein écran, plus rapide, directement depuis votre écran d’accueil.
                  </p>
                ) : (
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-xs font-medium leading-relaxed text-[#5f7082]">
                    Appuyez sur <Share size={13} className="inline text-[#087f71]" aria-hidden="true" /> Partager puis
                    « Sur l’écran d’accueil ».
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Masquer la bannière d’installation"
                className="rounded-lg p-1.5 text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            {canInstall ? (
              <div className="relative mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#087f71] px-4 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#066459] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
                >
                  <Download size={15} aria-hidden="true" />
                  Installer l’application
                </button>
              </div>
            ) : null}
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </PwaContext.Provider>
  );
}
