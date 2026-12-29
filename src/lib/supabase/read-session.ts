import "server-only"
import { createServerSupabaseClient } from "./server-client"
import { createSessionReadLimit } from "./session-read-limit"

type SupabaseAuth = Awaited<ReturnType<typeof createServerSupabaseClient>>["auth"]

export const readSession = async <T>(read: (auth: SupabaseAuth) => Promise<T>): Promise<T> => {
  const { limitedFetch, withinLimit } = createSessionReadLimit()
  const supabase = await createServerSupabaseClient({ fetch: limitedFetch })
  return withinLimit(read(supabase.auth))
}
