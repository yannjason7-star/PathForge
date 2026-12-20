import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

export type AuthenticatedContext = {
  supabase: ServerClient;
  user: User;
};

/**
 * Resolves the authenticated user from the request cookies (server-verified,
 * never the raw session payload) and redirects to /login when it is missing.
 *
 * Server Components / Route Handlers only. Call `await connection()` first in
 * Server Components so the route stays dynamic.
 */
export async function requireUser(): Promise<AuthenticatedContext> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return { supabase, user };
}
