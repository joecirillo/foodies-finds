import { describe, it, expect, vi } from "vitest"

vi.mock("./server-client", () => ({
  createServerSupabaseClient: vi.fn().mockResolvedValue({ auth: {} }),
}))

import { readSession } from "./read-session"

describe("readSession", () => {
  it("stops waiting when Supabase never answers", async () => {
    const timeout = new AbortController()
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeout.signal)

    const pending = readSession(() => new Promise(() => {}))
    timeout.abort(new DOMException("Timed out", "TimeoutError"))

    await expect(pending).rejects.toThrow("Timed out")
  })
})
