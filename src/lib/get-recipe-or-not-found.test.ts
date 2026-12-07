import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/api", () => ({ getRecipe: vi.fn() }))
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
}))

import { getRecipe } from "@/lib/api"
import { getRecipeOrNotFound } from "./get-recipe-or-not-found"

const apiError = (code: string) => Object.assign(new Error("failed"), { code })

beforeEach(() => vi.clearAllMocks())

describe("getRecipeOrNotFound", () => {
  it("shows the not-found page when the API says the recipe doesn't exist", async () => {
    vi.mocked(getRecipe).mockRejectedValue(apiError("404"))

    await expect(getRecipeOrNotFound("missing")).rejects.toThrow("NEXT_NOT_FOUND")
  })

  it("lets other failures reach the error boundary", async () => {
    vi.mocked(getRecipe).mockRejectedValue(apiError("500"))

    await expect(getRecipeOrNotFound("soup")).rejects.toThrow("failed")
  })
})
