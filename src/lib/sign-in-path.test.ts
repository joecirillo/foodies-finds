import { describe, it, expect } from "vitest"
import { signInPath } from "./sign-in-path"

describe("signInPath", () => {
  it("encodes the return path so its own query survives", () => {
    expect(signInPath("/recipe/browse?tag=soup&page=2")).toBe(
      "/sign-in?next=%2Frecipe%2Fbrowse%3Ftag%3Dsoup%26page%3D2",
    )
  })
})
