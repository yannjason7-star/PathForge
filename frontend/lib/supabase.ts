import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Browser Supabase client singleton kept for backwards compatibility.
 *
 * - Client Components can keep importing `supabase` from here.
 * - New Client Components should prefer `createClient` from "@/lib/supabase/client".
 * - Server Components MUST use `createClient` from "@/lib/supabase/server" so
 *   the request cookies (and therefore the RLS `auth.uid()`) are honoured.
 */
const { url, anonKey } = getSupabaseEnv();

export const supabase = createBrowserClient<Database>(url, anonKey);