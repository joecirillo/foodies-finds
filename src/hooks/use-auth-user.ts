"use client"

import { useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"
import { readSupabaseConfig } from "@/lib/supabase/supabase-config"

export type AuthUserState = User | null | undefined

export const useAuthUser = (): AuthUserState => {
  const [user, setUser] = useState<AuthUserState>(() => (readSupabaseConfig() ? undefined : null))

  useEffect(() => {
    if (!readSupabaseConfig()) return
    const { data } = createBrowserSupabaseClient().auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return user
}
