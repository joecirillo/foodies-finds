import "server-only"
import { createServerSupabaseClient } from "./server-client"
import { readSupabaseConfig } from "./supabase-config"

export const currentAccessToken = async (): Promise<string | null> => {
  if (!readSupabaseConfig()) return null
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}
