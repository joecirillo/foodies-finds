// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"

vi.mock("@/lib/viewer", () => ({ getSignedInUserId: vi.fn() }))
vi.mock("@/lib/is-server-action-request", () => ({ isServerActionRequest: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  }),
}))
vi.mock("./add-recipe", () => ({ AddRecipe: () => <form aria-label="New recipe" /> }))

import { getSignedInUserId } from "@/lib/viewer"
import { isServerActionRequest } from "@/lib/is-server-action-request"
import NewRecipePage from "./page"

describe("NewRecipePage", () => {
  it("sends signed-out visitors to sign in and back here", async () => {
    vi.mocked(getSignedInUserId).mockResolvedValueOnce(null)

    await expect(NewRecipePage()).rejects.toThrow("NEXT_REDIRECT /sign-in?next=%2Frecipe%2Fadd")
  })

  it("keeps the form open when a save finds the session has ended", async () => {
    vi.mocked(getSignedInUserId).mockResolvedValue(null)
    vi.mocked(isServerActionRequest).mockResolvedValueOnce(true)

    render(await NewRecipePage())

    expect(screen.getByRole("form", { name: "New recipe" })).toBeInTheDocument()
  })

  it("shows the form to a signed-in user", async () => {
    vi.mocked(getSignedInUserId).mockResolvedValueOnce("user-id")

    render(await NewRecipePage())

    expect(screen.getByRole("form", { name: "New recipe" })).toBeInTheDocument()
  })
})
