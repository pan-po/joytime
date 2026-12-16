import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Request-scoped Supabase client for Server Components, Server Actions and
 * Route Handlers. Reads the session from cookies; RLS applies.
 */
export async function createClient() {
  // Supabase validates the cookie session with Date.now(). Under Cache
  // Components that is an "unstable value" unless rendering has explicitly
  // moved to request time, so opt out of prerendering before touching it.
  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component where cookies are read-only.
            // The proxy refreshes sessions, so this is safe to ignore.
          }
        },
      },
    },
  );
}
