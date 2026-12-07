import "server-only"
import { createServerSupabaseClient } from "./server-client"
import { readSupabaseConfig } from "./supabase-config"

export const currentAccessToken = async (): Promise<string | null> => {
  if (!readSupabaseConfig()) return null
  try {
    const supabase = await createServerSupabaseClient()
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token ?? null
  } catch (err) {
    console.error("Failed to read access token:", err instanceof Error ? err.message : err)
    return null
  }
}
