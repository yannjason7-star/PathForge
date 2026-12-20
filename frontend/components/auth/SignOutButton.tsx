"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SignOutButtonProps = {
  className?: string;
  label?: string;
  iconSize?: number;
};

/**
 * Shared sign-out control used by every sidebar, header and pending screen.
 * Clears the Supabase cookie session then hard-navigates to /login so no
 * cached Server Component payload survives the logout.
 */
export default function SignOutButton({
  className,
  label = "Déconnexion",
  iconSize = 16,
}: SignOutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    if (loading) return;
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Even if the network call fails, the user must be able to leave.
    } finally {
      router.replace("/login");
      router.refresh();
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      disabled={loading}
      className={
        className ??
        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-[#758396] transition-all duration-100 hover:text-[#081e2c] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087f71]/40 disabled:opacity-60"
      }
    >
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin" aria-hidden="true" />
      ) : (
        <LogOut size={iconSize} aria-hidden="true" />
      )}
      {loading ? "Déconnexion…" : label}
    </button>
  );
}
