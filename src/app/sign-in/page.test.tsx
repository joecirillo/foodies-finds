// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("@/components/auth/google-sign-in-button", () => ({
  GoogleSignInButton: ({ next }: { next: string }) => <button data-next={next}>Google</button>,
}))

import SignInPage from "./page"

const renderPage = async (searchParams: Record<string, string>) =>
  render(
    await SignInPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(searchParams),
    } as PageProps<"/sign-in">),
  )

describe("SignInPage", () => {
  it("passes a safe return path to the sign-in button", async () => {
    await renderPage({ next: "/recipe/add" })

    expect(screen.getByRole("button")).toHaveAttribute("data-next", "/recipe/add")
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("drops a return path that points at another site", async () => {
    await renderPage({ next: "//evil.example" })

    expect(screen.getByRole("button")).toHaveAttribute("data-next", "/")
  })

  it("explains a failed sign-in", async () => {
    await renderPage({ error: "callback" })

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't sign you in")
  })
})
