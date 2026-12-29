import "server-only"
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr"
import { cookies } from "next/headers"
import { requireSupabaseConfig } from "./supabase-config"

type CookieStore = Awaited<ReturnType<typeof cookies>>
type CookiesToSet = Parameters<NonNullable<CookieMethodsServer["setAll"]>>[0]

const isReadOnlyCookieError = (err: unknown) =>
  err instanceof Error && err.message.includes("Cookies can only be modified")

const setCookiesWhereAllowed = (cookieStore: CookieStore, cookiesToSet: CookiesToSet) => {
  try {
    cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
  } catch (err) {
    if (!isReadOnlyCookieError(err)) throw err
  }
}

type ServerClientOptions = { fetch?: typeof fetch }

export const createServerSupabaseClient = async (options: ServerClientOptions = {}) => {
  const cookieStore = await cookies()
  const { url, anonKey } = requireSupabaseConfig()

  return createServerClient(url, anonKey, {
    global: { fetch: options.fetch },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => setCookiesWhereAllowed(cookieStore, cookiesToSet),
    },
  })
}
