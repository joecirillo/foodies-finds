"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { HugeiconsIcon } from "@hugeicons/react"
import { Login03Icon, Logout03Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"
import { useAuthUser } from "@/hooks/use-auth-user"
import { signInPath } from "@/lib/sign-in-path"

type AuthControlProps = { compact?: boolean; className?: string }

const HEADER_BUTTON_CLASS =
  "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"

const AUTH_PAGE_PREFIXES = ["/sign-in", "/auth/"]

const returnPathFor = (pathname: string) =>
  AUTH_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ? "/" : pathname

export const AuthControl = ({ compact = false, className }: AuthControlProps) => {
  const pathname = usePathname()
  const router = useRouter()
  const user = useAuthUser()

  const signOut = async () => {
    const logFailure = (reason: unknown) =>
      console.error("Failed to sign out:", reason instanceof Error ? reason.message : reason)
    try {
      const { error } = await createBrowserSupabaseClient().auth.signOut()
      if (error) return logFailure(error.message)
      router.refresh()
    } catch (err) {
      logFailure(err)
    }
  }

  if (user === undefined) {
    return <span aria-hidden className={cn(compact ? "h-11 w-20" : "h-11 w-24", className)} />
  }

  if (user === null) {
    return (
      <Button
        render={<Link href={signInPath(returnPathFor(pathname))} />}
        nativeButton={false}
        variant="ghost"
        size="lg"
        className={cn(HEADER_BUTTON_CLASS, "h-11 gap-1.5", className)}
      >
        <HugeiconsIcon icon={Login03Icon} className="size-4" />
        Sign in
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size={compact ? "icon-lg" : "lg"}
      className={cn(HEADER_BUTTON_CLASS, compact ? "size-11" : "h-11", "gap-1.5", className)}
      onClick={signOut}
      aria-label="Sign out"
    >
      <HugeiconsIcon icon={Logout03Icon} className={compact ? "size-5" : "size-4"} />
      {!compact && "Sign out"}
    </Button>
  )
}
