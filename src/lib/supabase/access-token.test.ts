import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("./server-client", () => ({ createServerSupabaseClient: vi.fn() }))
vi.mock("./supabase-config", () => ({
  readSupabaseConfig: () => ({ url: "https://x.supabase.co", anonKey: "anon" }),
}))

import { createServerSupabaseClient } from "./server-client"
import { currentAccessToken } from "./access-token"

const getSession = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(createServerSupabaseClient).mockResolvedValue({
    auth: { getSession },
  } as unknown as Awaited<ReturnType<typeof createServerSupabaseClient>>)
})

describe("currentAccessToken", () => {
  it("returns the signed-in user's token", async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: "user-token" } } })

    await expect(currentAccessToken()).resolves.toBe("user-token")
  })

  it("sends the write without a token when the session can't be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    getSession.mockRejectedValue(new Error("cookie store unavailable"))

    await expect(currentAccessToken()).resolves.toBeNull()
  })
})
