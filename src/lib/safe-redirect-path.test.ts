import { describe, it, expect } from "vitest"
import { safeRedirectPath } from "./safe-redirect-path"

describe("safeRedirectPath", () => {
  it("keeps a same-site path with its query", () => {
    expect(safeRedirectPath("/recipe/4?tab=steps")).toBe("/recipe/4?tab=steps")
  })

  it.each([
    ["missing", null],
    ["empty", ""],
    ["absolute URL", "https://evil.example/"],
    ["protocol-relative", "//evil.example"],
    ["backslash-relative", "/\\evil.example"],
    ["relative path", "recipe/4"],
  ])("falls back to the home page when the value is %s", (_, value) => {
    expect(safeRedirectPath(value)).toBe("/")
  })
})
