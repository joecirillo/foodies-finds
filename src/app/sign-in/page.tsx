import type { Metadata } from "next"
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button"
import { safeRedirectPath } from "@/lib/safe-redirect-path"

export const metadata: Metadata = {
  title: "Sign in",
}

const CALLBACK_ERROR_MESSAGE = "We couldn't sign you in. Please try again."

const firstValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

const SignInPage = async (props: PageProps<"/sign-in">) => {
  const searchParams = await props.searchParams
  const next = safeRedirectPath(firstValue(searchParams.next))
  const hasCallbackError = firstValue(searchParams.error) === "callback"

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-heading text-2xl font-semibold text-foreground">Sign in</h1>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        Sign in to add your recipes and edit the ones you&apos;ve shared.
      </p>
      {hasCallbackError && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {CALLBACK_ERROR_MESSAGE}
        </p>
      )}
      <div className="mt-8">
        <GoogleSignInButton next={next} />
      </div>
    </div>
  )
}

export default SignInPage
