import { describe, it, expect, vi, beforeEach } from "vitest"
import { NextRequest } from "next/server"

vi.mock("@/lib/api", () => ({ provisionCurrentUser: vi.fn() }))
vi.mock("@/lib/supabase/server-client", () => ({ createServerSupabaseClient: vi.fn() }))

import { GET } from "./route"
import { provisionCurrentUser } from "@/lib/api"
import { createServerSupabaseClient } from "@/lib/supabase/server-client"

const mockProvision = vi.mocked(provisionCurrentUser)
const exchangeCodeForSession = vi.fn()

const session = {
  access_token: "user-token",
  user: { id: "u1", user_metadata: { full_name: " Ada Lovelace " } },
}

const callback = (query: string) =>
  GET(new NextRequest(`http://localhost:3000/auth/callback${query}`))

const location = (res: Response) => res.headers.get("location")

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, "error").mockImplementation(() => {})
  vi.mocked(createServerSupabaseClient).mockResolvedValue({
    auth: { exchangeCodeForSession },
  } as unknown as Awaited<ReturnType<typeof createServerSupabaseClient>>)
})

describe("GET /auth/callback", () => {
  it("provisions the user with their token and returns them to where they started", async () => {
    exchangeCodeForSession.mockResolvedValueOnce({ data: { session }, error: null })
    mockProvision.mockResolvedValueOnce(undefined)

    const res = await callback("?code=abc&next=%2Frecipe%2F4")

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc")
    expect(mockProvision).toHaveBeenCalledWith("user-token", "Ada Lovelace")
    expect(location(res)).toBe("http://localhost:3000/recipe/4")
  })

  it("omits the display name when Google sent none", async () => {
    exchangeCodeForSession.mockResolvedValueOnce({
      data: { session: { ...session, user: { id: "u1", user_metadata: {} } } },
      error: null,
    })

    await callback("?code=abc")

    expect(mockProvision).toHaveBeenCalledWith("user-token", undefined)
  })

  it("sends the user back to sign in when the code exchange fails", async () => {
    exchangeCodeForSession.mockResolvedValueOnce({
      data: { session: null },
      error: { message: "invalid grant" },
    })

    const res = await callback("?code=bad&next=%2Frecipe%2Fadd")

    expect(mockProvision).not.toHaveBeenCalled()
    expect(location(res)).toBe("http://localhost:3000/sign-in?error=callback&next=%2Frecipe%2Fadd")
  })

  it.each([
    [
      "the exchange throws",
      () => exchangeCodeForSession.mockRejectedValueOnce(new TypeError("fetch failed")),
    ],
    [
      "Supabase isn't configured",
      () =>
        vi
          .mocked(createServerSupabaseClient)
          .mockRejectedValueOnce(
            new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set"),
          ),
    ],
  ])("sends the user back to sign in instead of failing when %s", async (_, arrange) => {
    arrange()

    const res = await callback("?code=abc&next=%2Frecipe%2Fadd")

    expect(mockProvision).not.toHaveBeenCalled()
    expect(location(res)).toBe("http://localhost:3000/sign-in?error=callback&next=%2Frecipe%2Fadd")
  })

  it("sends the user back to sign in when there is no code", async () => {
    const res = await callback("")

    expect(exchangeCodeForSession).not.toHaveBeenCalled()
    expect(location(res)).toBe("http://localhost:3000/sign-in?error=callback&next=%2F")
  })

  it("logs why the provider rejected the sign-in", async () => {
    await callback("?error=server_error&error_description=Unable+to+exchange%0Aexternal+code")

    expect(console.error).toHaveBeenCalledWith(
      "Sign-in callback had no code:",
      'error="server_error" error_description="Unable to exchange\\nexternal code"',
    )
  })

  it("keeps the user signed in and shows an error when provisioning fails", async () => {
    exchangeCodeForSession.mockResolvedValueOnce({ data: { session }, error: null })
    mockProvision.mockRejectedValueOnce(new Error("API 500"))

    const res = await callback("?code=abc&next=%2Frecipe%2F4")

    expect(location(res)).toBe("http://localhost:3000/auth/setup-failed?next=%2Frecipe%2F4")
  })

  it("ignores a next value that points at another site", async () => {
    exchangeCodeForSession.mockResolvedValueOnce({ data: { session }, error: null })

    const res = await callback("?code=abc&next=%2F%2Fevil.example")

    expect(location(res)).toBe("http://localhost:3000/")
  })
})
