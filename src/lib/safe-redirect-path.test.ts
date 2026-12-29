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
    ["only slashes", "//"],
    ["slash and backslash", "/\\"],
    ["malformed host", "//["],
    ["backslash-relative", "/\\evil.example"],
    ["relative path", "recipe/4"],
    ["tab-smuggled protocol-relative", "/\t/evil.example"],
    ["newline-smuggled protocol-relative", "/\n/evil.example"],
    ["carriage-return-smuggled protocol-relative", "/\r/evil.example"],
    ["dot-segment protocol-relative", "/.//evil.example"],
    ["parent-segment protocol-relative", "/..//evil.example"],
    ["nested parent-segment protocol-relative", "/a/..//evil.example"],
    ["dot-segment backslash-relative", "/.\\/evil.example"],
  ])("falls back to the home page when the value is %s", (_, value) => {
    expect(safeRedirectPath(value)).toBe("/")
  })
})
