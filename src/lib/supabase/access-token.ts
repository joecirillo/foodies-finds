import "server-only"
import { createServerSupabaseClient } from "./server-client"
import { readSupabaseConfig } from "./supabase-config"

// The token is only forwarded to recipe-api, which verifies it, so reading the session
// without verifying it here is safe.
export const currentAccessToken = async (): Promise<string | null> => {
  if (!readSupabaseConfig()) return null
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
