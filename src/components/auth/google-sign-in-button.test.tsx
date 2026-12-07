// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

vi.mock("@/lib/supabase/browser-client", () => ({ createBrowserSupabaseClient: vi.fn() }))

import { GoogleSignInButton, SIGN_IN_START_ERROR } from "./google-sign-in-button"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"

const signInWithOAuth = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.mocked(createBrowserSupabaseClient).mockReturnValue({
    auth: { signInWithOAuth },
  } as unknown as ReturnType<typeof createBrowserSupabaseClient>)
})

describe("GoogleSignInButton", () => {
  it("starts Google sign-in with a callback that returns to the requested page", async () => {
    signInWithOAuth.mockResolvedValueOnce({ data: {}, error: null })
    render(<GoogleSignInButton next="/recipe/4/edit" />)

    await userEvent.click(screen.getByRole("button", { name: "Continue with Google" }))

    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=%2Frecipe%2F4%2Fedit`,
      },
    })
    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("shows an error and re-enables the button when sign-in cannot start", async () => {
    signInWithOAuth.mockResolvedValueOnce({ data: {}, error: { message: "provider disabled" } })
    render(<GoogleSignInButton next="/" />)

    await userEvent.click(screen.getByRole("button", { name: "Continue with Google" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(SIGN_IN_START_ERROR)
    expect(screen.getByRole("button")).toBeEnabled()
  })

  it("shows an error instead of crashing when Supabase isn't configured", async () => {
    vi.mocked(createBrowserSupabaseClient).mockImplementationOnce(() => {
      throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set")
    })
    render(<GoogleSignInButton next="/" />)

    await userEvent.click(screen.getByRole("button", { name: "Continue with Google" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(SIGN_IN_START_ERROR)
  })
})
