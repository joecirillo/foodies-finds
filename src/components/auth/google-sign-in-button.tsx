"use client"

import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { GoogleIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"

export const SIGN_IN_START_ERROR = "We couldn't start Google sign-in. Please try again."

export const GoogleSignInButton = ({ next }: { next: string }) => {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const signIn = async () => {
    setPending(true)
    setError(null)
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
    const { error: signInError } = await createBrowserSupabaseClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    })
    if (signInError) {
      console.error("Failed to start Google sign-in:", signInError.message)
      setError(SIGN_IN_START_ERROR)
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Button size="lg" className="h-12 w-full gap-2 text-base" disabled={pending} onClick={signIn}>
        <HugeiconsIcon icon={GoogleIcon} className="size-5" />
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
