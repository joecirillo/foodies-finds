import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/api", () => ({ getCurrentUserProfile: vi.fn() }))
vi.mock("next/server", () => ({ connection: vi.fn().mockResolvedValue(undefined) }))
vi.mock("@/lib/supabase/server-client", () => ({ createServerSupabaseClient: vi.fn() }))
vi.mock("@/lib/supabase/supabase-config", () => ({
  readSupabaseConfig: () => ({ url: "https://x.supabase.co", anonKey: "anon" }),
}))

import { getCurrentUserProfile } from "@/lib/api"
import { createServerSupabaseClient } from "@/lib/supabase/server-client"
import { getViewer } from "./viewer"
import type { UserProfile } from "@/types/user"

const getClaims = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(createServerSupabaseClient).mockResolvedValue({
    auth: { getClaims },
  } as unknown as Awaited<ReturnType<typeof createServerSupabaseClient>>)
})

describe("getViewer", () => {
  it("treats a failed claims check as signed out so public pages still render", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    getClaims.mockRejectedValue(new Error("JWKS fetch failed"))

    await expect(getViewer()).resolves.toBeNull()
    expect(getCurrentUserProfile).not.toHaveBeenCalled()
  })

  it("returns null for a signed-out visitor without calling the API", async () => {
    getClaims.mockResolvedValueOnce({ data: null })

    expect(await getViewer()).toBeNull()
    expect(getCurrentUserProfile).not.toHaveBeenCalled()
  })

  it("returns the user ID and admin flag for a signed-in user", async () => {
    getClaims.mockResolvedValueOnce({ data: { claims: { sub: "u1" } } })
    vi.mocked(getCurrentUserProfile).mockResolvedValueOnce({ isAdmin: true } as UserProfile)

    expect(await getViewer()).toEqual({ id: "u1", isAdmin: true })
  })

  it("treats the user as a non-admin when the profile can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    getClaims.mockResolvedValueOnce({ data: { claims: { sub: "u1" } } })
    vi.mocked(getCurrentUserProfile).mockRejectedValueOnce(new Error("API 500"))

    expect(await getViewer()).toEqual({ id: "u1", isAdmin: false })
  })
})
