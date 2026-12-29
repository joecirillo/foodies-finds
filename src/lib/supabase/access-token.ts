import "server-only"
import { readSession } from "./read-session"
import { readSupabaseConfig } from "./supabase-config"

export const currentAccessToken = async (): Promise<string | null> => {
  if (!readSupabaseConfig()) return null
  try {
    const { data } = await readSession((auth) => auth.getSession())
    return data.session?.access_token ?? null
  } catch (err) {
    console.error("Failed to read access token:", err instanceof Error ? err.message : err)
    return null
  }
}
