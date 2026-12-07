import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { readSupabaseConfig } from "./supabase-config"

export const refreshSession = async (request: NextRequest): Promise<NextResponse> => {
  let response = NextResponse.next({ request })

  // Without Supabase configured, sign-in is unavailable but anonymous browsing must keep working.
  const config = readSupabaseConfig()
  if (!config) return response

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        )
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  await supabase.auth.getClaims()
  return response
}
