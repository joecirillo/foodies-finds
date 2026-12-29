// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest"
import { act, renderHook } from "@testing-library/react"
import type { Session } from "@supabase/supabase-js"

vi.mock("@/lib/supabase/browser-client", () => ({ createBrowserSupabaseClient: vi.fn() }))
vi.mock("@/lib/supabase/supabase-config", () => ({ readSupabaseConfig: vi.fn() }))

import { createBrowserSupabaseClient } from "@/lib/supabase/browser-client"
import { readSupabaseConfig } from "@/lib/supabase/supabase-config"
import { useAuthUser } from "./use-auth-user"

const unsubscribe = vi.fn()
let emitSession: (session: Session | null) => void = () => {}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(readSupabaseConfig).mockReturnValue({ url: "https://x.supabase.co", anonKey: "anon" })
  vi.mocked(createBrowserSupabaseClient).mockReturnValue({
    auth: {
      onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
        emitSession = (session) => callback("INITIAL_SESSION", session)
        return { data: { subscription: { unsubscribe } } }
      },
    },
  } as unknown as ReturnType<typeof createBrowserSupabaseClient>)
})

describe("useAuthUser", () => {
  it("is undefined until the session is known, then follows it", () => {
    const { result } = renderHook(() => useAuthUser())
    expect(result.current).toBeUndefined()

    act(() => emitSession({ user: { id: "u1" } } as Session))
    expect(result.current).toMatchObject({ id: "u1" })

    act(() => emitSession(null))
    expect(result.current).toBeNull()
  })

  it("treats a site without Supabase configured as signed out instead of crashing", () => {
    vi.mocked(readSupabaseConfig).mockReturnValue(null)

    const { result } = renderHook(() => useAuthUser())

    expect(result.current).toBeNull()
    expect(createBrowserSupabaseClient).not.toHaveBeenCalled()
  })

  it("stops listening when unmounted", () => {
    const { unmount } = renderHook(() => useAuthUser())

    unmount()

    expect(unsubscribe).toHaveBeenCalled()
  })
})
