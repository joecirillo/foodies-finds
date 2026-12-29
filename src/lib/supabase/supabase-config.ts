export type SupabaseConfig = { url: string; anonKey: string }

export const readSupabaseConfig = (): SupabaseConfig | null => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return url && anonKey ? { url, anonKey } : null
}

export const requireSupabaseConfig = (): SupabaseConfig => {
  const config = readSupabaseConfig()
  if (!config) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set")
  }
  return config
}
