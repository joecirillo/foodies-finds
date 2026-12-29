// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import type { Recipe } from "@/types/recipe"

vi.mock("@/lib/api", () => ({ getRecipe: vi.fn() }))
vi.mock("@/lib/viewer", () => ({ getViewer: vi.fn() }))
vi.mock("@/lib/is-server-action-request", () => ({ isServerActionRequest: vi.fn() }))
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`)
  }),
}))
vi.mock("./edit-recipe-form", () => ({
  EditRecipeForm: ({ recipe }: { recipe: Recipe }) => <form aria-label={`Edit ${recipe.name}`} />,
}))

import { getRecipe } from "@/lib/api"
import { isServerActionRequest } from "@/lib/is-server-action-request"
import { getViewer } from "@/lib/viewer"
import { NOT_RECIPE_OWNER_MESSAGE } from "@/lib/write-error-message"
import EditRecipePage from "./page"

const recipe = { id: 7, name: "Soup", ownerUserId: "owner-id" } as Recipe

const renderPage = async () =>
  render(
    await EditRecipePage({
      params: Promise.resolve({ slug: "7" }),
    } as PageProps<"/recipe/[slug]/edit">),
  )

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getRecipe).mockResolvedValue(recipe)
})

describe("EditRecipePage", () => {
  it("sends signed-out visitors to sign in and back to this page", async () => {
    vi.mocked(getViewer).mockResolvedValueOnce(null)

    await expect(renderPage()).rejects.toThrow("NEXT_REDIRECT /sign-in?next=%2Frecipe%2F7%2Fedit")
  })

  it("keeps the form open when a save finds the session has ended", async () => {
    vi.mocked(getViewer).mockResolvedValue(null)
    vi.mocked(isServerActionRequest).mockResolvedValueOnce(true)

    await renderPage()

    expect(screen.getByRole("form", { name: "Edit Soup" })).toBeInTheDocument()
  })

  it("shows the form to the owner", async () => {
    vi.mocked(getViewer).mockResolvedValueOnce({ id: "owner-id", isAdmin: false })

    await renderPage()

    expect(screen.getByRole("form", { name: "Edit Soup" })).toBeInTheDocument()
  })

  it("tells other users they can't edit the recipe", async () => {
    vi.mocked(getViewer).mockResolvedValueOnce({ id: "other-id", isAdmin: false })

    await renderPage()

    expect(screen.queryByRole("form")).not.toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(NOT_RECIPE_OWNER_MESSAGE)
    expect(screen.getByText("Back to recipe").closest("a")).toHaveAttribute("href", "/recipe/7")
  })

  it("keeps recipes without an owner admin-only", async () => {
    vi.mocked(getRecipe).mockResolvedValueOnce({ ...recipe, ownerUserId: null })
    vi.mocked(getViewer).mockResolvedValueOnce({ id: "other-id", isAdmin: false })

    await renderPage()

    expect(screen.queryByRole("form")).not.toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(NOT_RECIPE_OWNER_MESSAGE)
  })
})
