import { describe, it, expect, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"

vi.mock("@supabase/ssr", () => ({ createServerClient: vi.fn() }))
vi.mock("./supabase-config", () => ({ readSupabaseConfig: vi.fn() }))

import { createServerClient } from "@supabase/ssr"
import { readSupabaseConfig } from "./supabase-config"
import { refreshSession } from "./refresh-session"

const getClaims = vi.fn()
const request = () => new NextRequest("https://site.example/recipe/browse")

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(readSupabaseConfig).mockReturnValue({ url: "https://x.supabase.co", anonKey: "anon" })
  vi.mocked(createServerClient).mockReturnValue({ auth: { getClaims } } as unknown as ReturnType<
    typeof createServerClient
  >)
})

describe("refreshSession", () => {
  it("passes requests through when Supabase isn't configured", async () => {
    vi.mocked(readSupabaseConfig).mockReturnValue(null)

    const response = await refreshSession(request())

    expect(response.headers.get("x-middleware-next")).toBe("1")
    expect(createServerClient).not.toHaveBeenCalled()
  })

  it("keeps the site browsable when Supabase can't be reached", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    getClaims.mockRejectedValue(new TypeError("fetch failed"))

    const response = await refreshSession(request())

    expect(response.headers.get("x-middleware-next")).toBe("1")
  })

  it("stops waiting when Supabase never answers", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const timeout = new AbortController()
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal)
    getClaims.mockReturnValue(new Promise(() => {}))

    const pending = refreshSession(request())
    timeout.abort(new DOMException("Timed out", "TimeoutError"))

    expect((await pending).headers.get("x-middleware-next")).toBe("1")
  })
})
