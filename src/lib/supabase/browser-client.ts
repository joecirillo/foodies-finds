import { createBrowserClient } from "@supabase/ssr"
import { requireSupabaseConfig } from "./supabase-config"

export const createBrowserSupabaseClient = () => {
  const { url, anonKey } = requireSupabaseConfig()
  return createBrowserClient(url, anonKey)
}
