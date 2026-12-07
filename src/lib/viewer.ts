import "server-only"
import { connection } from "next/server"
import { getCurrentUserProfile } from "@/lib/api"
import { createServerSupabaseClient } from "@/lib/supabase/server-client"
import { readSupabaseConfig } from "@/lib/supabase/supabase-config"
import type { Viewer } from "@/types/user"

export const getSignedInUserId = async (): Promise<string | null> => {
  await connection()
  if (!readSupabaseConfig()) return null
  try {
    const supabase = await createServerSupabaseClient()
    const { data } = await supabase.auth.getClaims()
    return data?.claims?.sub ?? null
  } catch (err) {
    console.error("Failed to read signed-in user:", err instanceof Error ? err.message : err)
    return null
  }
}

const fetchIsAdmin = async (): Promise<boolean> => {
  try {
    return (await getCurrentUserProfile())?.isAdmin ?? false
  } catch (err) {
    console.error("Failed to load user profile:", err instanceof Error ? err.message : err)
    return false
  }
}

export const getViewer = async (): Promise<Viewer | null> => {
  const id = await getSignedInUserId()
  return id ? { id, isAdmin: await fetchIsAdmin() } : null
}
