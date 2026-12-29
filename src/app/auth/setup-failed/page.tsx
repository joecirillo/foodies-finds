import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { safeRedirectPath } from "@/lib/safe-redirect-path"

export const metadata: Metadata = {
  title: "Account setup incomplete",
}

const SetupFailedPage = async (props: PageProps<"/auth/setup-failed">) => {
  const { next } = await props.searchParams
  const continueTo = safeRedirectPath(Array.isArray(next) ? next[0] : next)

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="font-heading text-2xl font-semibold text-foreground">You&apos;re signed in</h1>
      <p role="alert" className="mt-3 text-base leading-relaxed text-muted-foreground">
        We couldn&apos;t finish setting up your account, so some details may be missing. You can
        keep browsing. If saving a recipe fails, sign out and sign in again.
      </p>
      <Button
        render={<Link href={continueTo} />}
        nativeButton={false}
        size="lg"
        className="mt-8 h-12 w-full text-base"
      >
        Continue
      </Button>
    </div>
  )
}

export default SetupFailedPage
