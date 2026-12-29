import { NextResponse, type NextRequest } from "next/server"
import type { Session, User } from "@supabase/supabase-js"
import { provisionCurrentUser } from "@/lib/api"
import { safeRedirectPath } from "@/lib/safe-redirect-path"
import { createServerSupabaseClient } from "@/lib/supabase/server-client"

const googleDisplayName = (user: User): string | undefined => {
  const fullName: unknown = user.user_metadata?.full_name
  return typeof fullName === "string" && fullName.trim() ? fullName.trim() : undefined
}

const redirectTo = (path: string, request: NextRequest) =>
  NextResponse.redirect(new URL(path, request.nextUrl.origin))

const exchangeCodeForSession = async (code: string): Promise<Session | null> => {
  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) console.error("Failed to exchange sign-in code:", error.message)
    return data.session
  } catch (err) {
    console.error("Failed to exchange sign-in code:", err instanceof Error ? err.message : err)
    return null
  }
}

const PROVIDER_ERROR_PARAMS = ["error", "error_code", "error_description"]

const logMissingCode = (params: URLSearchParams) => {
  const reasons = PROVIDER_ERROR_PARAMS.flatMap((name) => {
    const value = params.get(name)
    return value ? [`${name}=${JSON.stringify(value.slice(0, 200))}`] : []
  })
  console.error("Sign-in callback had no code:", reasons.join(" ") || "no reason given")
}

const withNext = (path: string, next: string) => `${path}next=${encodeURIComponent(next)}`

export const GET = async (request: NextRequest) => {
  const next = safeRedirectPath(request.nextUrl.searchParams.get("next"))
  const code = request.nextUrl.searchParams.get("code")
  const signInFailed = () => redirectTo(withNext("/sign-in?error=callback&", next), request)

  if (!code) {
    logMissingCode(request.nextUrl.searchParams)
    return signInFailed()
  }

  const session = await exchangeCodeForSession(code)
  if (!session) return signInFailed()

  try {
    await provisionCurrentUser(session.access_token, googleDisplayName(session.user))
  } catch (err) {
    console.error("Failed to provision user:", err instanceof Error ? err.message : err)
    return redirectTo(withNext("/auth/setup-failed?", next), request)
  }

  return redirectTo(next, request)
}
