// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest"
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Session } from "@supabase/supabase-js"

vi.mock("@/lib/supabase/browser-client", () => ({ createBrowserSupabaseClient: vi.fn() }))
vi.mock("@/lib/supabase/supabase-config", () => ({
  readSupabaseConfig: () => ({ url: "https://x.supabase.co", anonKey: "anon" }),
}))
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ refresh }),
}))

import { AuthControl } from "./auth-control"
import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"

let pathname = "/recipe/4"
const refresh = vi.fn()
const signOut = vi.fn()
const unsubscribe = vi.fn()
let emitSession: (session: Session | null) => void = () => {}

beforeEach(() => {
  vi.clearAllMocks()
  pathname = "/recipe/4"
  vi.mocked(createBrowserSupabaseClient).mockReturnValue({
    auth: {
      onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
        emitSession = (session) => callback("INITIAL_SESSION", session)
        return { data: { subscription: { unsubscribe } } }
      },
      signOut,
    },
  } as unknown as ReturnType<typeof createBrowserSupabaseClient>)
})

const signedInSession = { user: { id: "u1" } } as Session

describe("AuthControl", () => {
  it("renders nothing interactive until the session is known", () => {
    render(<AuthControl />)

    expect(screen.queryByRole("link")).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("links signed-out visitors to sign in and back to the current page", () => {
    render(<AuthControl />)
    act(() => emitSession(null))

    expect(screen.getByText("Sign in").closest("a")).toHaveAttribute(
      "href",
      "/sign-in?next=%2Frecipe%2F4",
    )
  })

  it("returns to the home page when sign-in starts from an auth page", () => {
    pathname = "/sign-in"
    render(<AuthControl />)
    act(() => emitSession(null))

    expect(screen.getByText("Sign in").closest("a")).toHaveAttribute("href", "/sign-in?next=%2F")
  })

  it("signs a signed-in user out and refreshes the page", async () => {
    signOut.mockResolvedValueOnce({ error: null })
    render(<AuthControl compact />)
    act(() => emitSession(signedInSession))

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }))

    expect(signOut).toHaveBeenCalled()
    expect(refresh).toHaveBeenCalled()
  })

  it("stays signed in when sign-out fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    signOut.mockResolvedValueOnce({ error: { message: "network" } })
    render(<AuthControl />)
    act(() => emitSession(signedInSession))

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }))

    expect(refresh).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument()
  })

  it("stays signed in when the sign-out request throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    signOut.mockRejectedValueOnce(new TypeError("fetch failed"))
    render(<AuthControl />)
    act(() => emitSession(signedInSession))

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }))

    expect(console.error).toHaveBeenCalledWith("Failed to sign out:", "fetch failed")
    expect(refresh).not.toHaveBeenCalled()
  })
})
