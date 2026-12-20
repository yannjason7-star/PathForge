"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldQuestion,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";

type ToastVariant = "success" | "error" | "info" | "warning";

type ToastItem = {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  duration: number;
};

export type ToastApi = {
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
};

export type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
};

type ConfirmRequest = ConfirmOptions & {
  resolve: (value: boolean) => void;
};

type ToastContextValue = {
  api: ToastApi;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast() must be used inside <ToastProvider>.");
  }
  return context.api;
}

export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useConfirm() must be used inside <ToastProvider>.");
  }
  return context.confirm;
}

const VARIANT_STYLES: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; tile: string; bar: string; label: string }
> = {
  success: {
    icon: CheckCircle2,
    tile: "bg-[#e6f2f1] text-[#087f71]",
    bar: "bg-[#087f71]",
    label: "Succès",
  },
  error: {
    icon: XCircle,
    tile: "bg-red-50 text-red-600",
    bar: "bg-red-500",
    label: "Erreur",
  },
  warning: {
    icon: AlertTriangle,
    tile: "bg-orange-50 text-[#b8862f]",
    bar: "bg-[#c5a059]",
    label: "Attention",
  },
  info: {
    icon: Info,
    tile: "bg-[#081e2c] text-[#8fe4d6]",
    bar: "bg-[#081e2c]",
    label: "Information",
  },
};

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const confirmRef = useRef<ConfirmRequest | null>(null);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((previous) => previous.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (variant: ToastVariant, message: string, title?: string) => {
      const id = makeId();
      const duration = variant === "error" ? 6500 : 4500;
      setToasts((previous) => [
        ...previous.slice(-3),
        { id, variant, message, title, duration },
      ]);
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((previous) => previous.filter((item) => item.id !== id));
      }, duration);
      timersRef.current.set(id, timer);
    },
    [],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message, title) => push("success", message, title),
      error: (message, title) => push("error", message, title),
      info: (message, title) => push("info", message, title),
      warning: (message, title) => push("warning", message, title),
      dismiss,
    }),
    [dismiss, push],
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      const request: ConfirmRequest = { ...options, resolve };
      confirmRef.current = request;
      setConfirmRequest(request);
    });
  }, []);

  const resolveConfirm = useCallback((value: boolean) => {
    const current = confirmRef.current;
    if (!current) return;
    confirmRef.current = null;
    current.resolve(value);
    setConfirmRequest(null);
  }, []);

  const contextValue = useMemo<ToastContextValue>(
    () => ({ api, confirm }),
    [api, confirm],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Floating glassmorphism toast viewport */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 top-3 z-[100] flex flex-col items-end gap-2.5 sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[390px]"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} />
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirmRequest ? (
          <ConfirmDialog
            key="pf-confirm"
            request={confirmRequest}
            onResolve={resolveConfirm}
          />
        ) : null}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const style = VARIANT_STYLES[toast.variant];
  const Icon = style.icon;

  return (
    <motion.div
      layout
      role="status"
      initial={{ opacity: 0, y: -18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 44, scale: 0.92 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      className="pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-white/70 bg-white/90 p-4 pr-10 shadow-[0_24px_60px_-24px_rgba(8,30,44,0.45)] backdrop-blur-xl"
    >
      <span className={`absolute inset-y-0 left-0 w-1.5 ${style.bar}`} aria-hidden="true" />
      <div className="flex items-start gap-3 pl-1.5">
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.tile}`}
          aria-hidden="true"
        >
          <Icon size={16} />
        </span>
        <div className="min-w-0 flex-1">
          {toast.title ? (
            <p className="text-[13px] font-bold text-[#081e2c]">{toast.title}</p>
          ) : (
            <span className="sr-only">{style.label}</span>
          )}
          <p className="text-[12.5px] font-medium leading-relaxed text-[#35485b]">
            {toast.message}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Fermer la notification"
        className="absolute right-2 top-2 rounded-lg p-1.5 text-[#758396] transition-colors hover:bg-[#f4f6fb] hover:text-[#081e2c] active:scale-95"
      >
        <X size={14} aria-hidden="true" />
      </button>
      <motion.span
        aria-hidden="true"
        className={`absolute bottom-0 left-0 h-0.5 ${style.bar}`}
        initial={{ width: "100%" }}
        animate={{ width: 0 }}
        transition={{ duration: toast.duration / 1000, ease: "linear" }}
      />
    </motion.div>
  );
}

function ConfirmDialog({
  request,
  onResolve,
}: {
  request: ConfirmRequest;
  onResolve: (value: boolean) => void;
}) {
  const {
    title,
    description,
    confirmLabel = "Confirmer",
    cancelLabel = "Annuler",
    tone = "primary",
  } = request;
  const isDanger = tone === "danger";

  const cancel = useCallback(() => onResolve(false), [onResolve]);
  const accept = useCallback(() => onResolve(true), [onResolve]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [cancel]);

  const Icon = isDanger ? TriangleAlert : ShieldQuestion;

  return (
    <motion.div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#081e2c]/55 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={cancel}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="pf-confirm-title"
        aria-describedby={description ? "pf-confirm-description" : undefined}
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/70 bg-white p-6 shadow-[0_30px_80px_-24px_rgba(8,30,44,0.5)]"
      >
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
            isDanger ? "bg-red-50 text-red-600" : "bg-[#e6f2f1] text-[#087f71]"
          }`}
          aria-hidden="true"
        >
          <Icon size={22} />
        </div>
        <h2 id="pf-confirm-title" className="mt-4 text-lg font-bold text-[#081e2c]">
          {title}
        </h2>
        {description ? (
          <p
            id="pf-confirm-description"
            className="mt-2 text-[13px] font-medium leading-relaxed text-[#5f7082]"
          >
            {description}
          </p>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={cancel}
            className="min-h-[44px] rounded-xl border border-[#e7edf3] bg-white px-4 text-sm font-bold text-[#081e2c] transition-all duration-150 hover:bg-[#f4f6fb] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={accept}
            autoFocus
            className={`min-h-[44px] rounded-xl px-4 text-sm font-bold text-white shadow-sm transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
              isDanger
                ? "bg-red-600 hover:bg-red-700 focus-visible:ring-red-400"
                : "bg-[#087f71] hover:bg-[#066459] focus-visible:ring-[#087f71]/50"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
