import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { requireSupabaseConfig } from "./supabase-config"

export const createServerSupabaseClient = async () => {
  const cookieStore = await cookies()
  const { url, anonKey } = requireSupabaseConfig()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components can't write cookies. proxy.ts refreshes the session on every
          // request, so a refresh attempted during rendering can safely be dropped.
        }
      },
    },
  })
}
