"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { HugeiconsIcon } from "@hugeicons/react"
import { Login03Icon, Logout03Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"

type AuthControlProps = { compact?: boolean; className?: string }

const HEADER_BUTTON_CLASS =
  "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"

const AUTH_PAGE_PREFIXES = ["/sign-in", "/auth/"]

const returnPathFor = (pathname: string) =>
  AUTH_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ? "/" : pathname

export const AuthControl = ({ compact = false, className }: AuthControlProps) => {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    const { data } = createBrowserSupabaseClient().auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signOut = async () => {
    const { error } = await createBrowserSupabaseClient().auth.signOut()
    if (error) {
      console.error("Failed to sign out:", error.message)
      return
    }
    router.refresh()
  }

  if (user === undefined) {
    return <span aria-hidden className={cn(compact ? "size-8" : "h-10 w-24", className)} />
  }

  if (user === null) {
    return (
      <Button
        render={<Link href={`/sign-in?next=${encodeURIComponent(returnPathFor(pathname))}`} />}
        nativeButton={false}
        variant="ghost"
        size={compact ? "sm" : "lg"}
        className={cn(HEADER_BUTTON_CLASS, "gap-1.5", className)}
      >
        <HugeiconsIcon icon={Login03Icon} className="size-4" />
        Sign in
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size={compact ? "icon-sm" : "lg"}
      className={cn(HEADER_BUTTON_CLASS, "gap-1.5", className)}
      onClick={signOut}
      aria-label="Sign out"
    >
      <HugeiconsIcon icon={Logout03Icon} className={compact ? "size-5" : "size-4"} />
      {!compact && "Sign out"}
    </Button>
  )
}
