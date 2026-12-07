import { describe, it, expect, vi, beforeEach } from "vitest"
import type {
  SaveRecipeRequest,
  EditRecipeRequest,
  PresignedImageUpload,
  Recipe,
  RecipeImportPreview,
} from "@/types/recipe"

vi.mock("@/lib/api", () => ({
  addRecipe: vi.fn(),
  updateRecipe: vi.fn(),
  updateRecipeImage: vi.fn(),
  presignRecipeImageUpload: vi.fn(),
  deleteRecipeImage: vi.fn(),
  importRecipeFromUrl: vi.fn(),
  RECIPES_LIST_TAG: "recipes-list",
}))

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}))

import {
  addRecipe,
  updateRecipe,
  updateRecipeImage,
  presignRecipeImageUpload,
  deleteRecipeImage,
  importRecipeFromUrl,
  RECIPES_LIST_TAG,
} from "@/lib/api"
import { revalidatePath, updateTag } from "next/cache"
import {
  NOT_RECIPE_OWNER_MESSAGE,
  SERVER_ERROR_MESSAGE,
  SIGN_IN_AGAIN_MESSAGE,
} from "@/lib/write-error-message"
import {
  addRecipeAction,
  updateRecipeAction,
  presignRecipeImageUploadAction,
  attachRecipeImageAction,
  deleteRecipeImageAction,
  importRecipeFromUrlAction,
} from "./recipe"

const mockAddRecipe = vi.mocked(addRecipe)
const mockUpdateRecipe = vi.mocked(updateRecipe)
const mockUpdateRecipeImage = vi.mocked(updateRecipeImage)
const mockPresignRecipeImageUpload = vi.mocked(presignRecipeImageUpload)
const mockDeleteRecipeImage = vi.mocked(deleteRecipeImage)
const mockImportRecipeFromUrl = vi.mocked(importRecipeFromUrl)
const mockRevalidatePath = vi.mocked(revalidatePath)
const mockUpdateTag = vi.mocked(updateTag)

beforeEach(() => {
  mockAddRecipe.mockReset()
  mockUpdateRecipe.mockReset()
  mockUpdateRecipeImage.mockReset()
  mockPresignRecipeImageUpload.mockReset()
  mockDeleteRecipeImage.mockReset()
  mockImportRecipeFromUrl.mockReset()
  mockRevalidatePath.mockReset()
  mockUpdateTag.mockReset()
})

describe("addRecipeAction", () => {
  it("returns { ok: true, id } on success", async () => {
    mockAddRecipe.mockResolvedValueOnce({ id: 5 } as Recipe)

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({ ok: true, id: 5 })
  })

  it("returns error when response has no id (null)", async () => {
    mockAddRecipe.mockResolvedValueOnce({ id: null } as Recipe)

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Recipe was saved but no ID was returned",
    })
  })

  it("returns error when response has no id (0)", async () => {
    mockAddRecipe.mockResolvedValueOnce({ id: 0 } as Recipe)

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Recipe was saved but no ID was returned",
    })
  })

  it("returns a generic error when addRecipe throws a 500 API error", async () => {
    const err = Object.assign(new Error("API 500"), { code: "500" })
    mockAddRecipe.mockRejectedValueOnce(err)

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Something went wrong on our end. Please try again.",
    })
  })

  it("returns the API error message when addRecipe throws a non-500 error", async () => {
    const err = Object.assign(new Error("API 400"), { code: "400" })
    mockAddRecipe.mockRejectedValueOnce(err)

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({ ok: false, error: "API 400" })
  })

  it("returns fallback error when thrown value is not an Error instance", async () => {
    mockAddRecipe.mockRejectedValueOnce("something went wrong")

    const result = await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(result).toEqual({ ok: false, error: "Failed to save recipe" })
  })

  it("calls updateTag with the recipes list tag on success", async () => {
    mockAddRecipe.mockResolvedValueOnce({ id: 5 } as Recipe)

    await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(mockUpdateTag).toHaveBeenCalledWith(RECIPES_LIST_TAG)
  })

  it("does not call updateTag when save fails", async () => {
    const err = Object.assign(new Error("API 500"), { code: "500" })
    mockAddRecipe.mockRejectedValueOnce(err)

    await addRecipeAction({ name: "Pizza" } as SaveRecipeRequest)
    expect(mockUpdateTag).not.toHaveBeenCalled()
  })
})

describe("updateRecipeAction", () => {
  it("returns { ok: true, id } on success", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: 7 } as Recipe)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({ ok: true, id: 7 })
  })

  it("calls revalidatePath with the recipe path on success", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: 7 } as Recipe)

    await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(mockRevalidatePath).toHaveBeenCalledWith("/recipe/7")
  })

  it("calls updateRecipe with the given id and payload", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: 3 } as Recipe)
    const payload = { name: "Pasta" } as EditRecipeRequest

    await updateRecipeAction(3, payload)
    expect(mockUpdateRecipe).toHaveBeenCalledWith(3, payload)
  })

  it("returns error when response has no id (null)", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: null } as Recipe)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Recipe was updated but no ID was returned",
    })
  })

  it("returns error when response has no id (0)", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: 0 } as Recipe)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Recipe was updated but no ID was returned",
    })
  })

  it("returns a generic error when updateRecipe throws a 500 API error", async () => {
    const err = Object.assign(new Error("API 500"), { code: "500" })
    mockUpdateRecipe.mockRejectedValueOnce(err)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({
      ok: false,
      error: "Something went wrong on our end. Please try again.",
    })
  })

  it("returns the API error message when updateRecipe throws a client error", async () => {
    const err = Object.assign(new Error("Name is too long"), { code: "400" })
    mockUpdateRecipe.mockRejectedValueOnce(err)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({ ok: false, error: "Name is too long" })
  })

  it("hides upstream details when updateRecipe gets a 503", async () => {
    const err = Object.assign(new Error("API 503"), { code: "503" })
    mockUpdateRecipe.mockRejectedValueOnce(err)

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({ ok: false, error: SERVER_ERROR_MESSAGE })
  })

  it("returns fallback error when thrown value is not an Error instance", async () => {
    mockUpdateRecipe.mockRejectedValueOnce("oops")

    const result = await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(result).toEqual({ ok: false, error: "Failed to update recipe" })
  })

  it("does not call revalidatePath when update fails", async () => {
    const err = Object.assign(new Error("API 500"), { code: "500" })
    mockUpdateRecipe.mockRejectedValueOnce(err)

    await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(mockRevalidatePath).not.toHaveBeenCalled()
  })

  it("calls updateTag with the recipes list tag on success", async () => {
    mockUpdateRecipe.mockResolvedValueOnce({ id: 7 } as Recipe)

    await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(mockUpdateTag).toHaveBeenCalledWith(RECIPES_LIST_TAG)
  })

  it("does not call updateTag when update fails", async () => {
    const err = Object.assign(new Error("API 500"), { code: "500" })
    mockUpdateRecipe.mockRejectedValueOnce(err)

    await updateRecipeAction(7, { name: "Pizza" } as EditRecipeRequest)
    expect(mockUpdateTag).not.toHaveBeenCalled()
  })
})

describe("presignRecipeImageUploadAction", () => {
  it("returns { ok: true, ...presigned } on success", async () => {
    const presigned: PresignedImageUpload = {
      uploadUrl: "https://account.r2.cloudflarestorage.com/signed",
      key: "recipes/abc-123.jpg",
      imageUrl: "https://cdn.foodiesfinds.com/recipes/abc-123.jpg",
    }
    mockPresignRecipeImageUpload.mockResolvedValueOnce(presigned)

    const result = await presignRecipeImageUploadAction("image/jpeg", 1024)
    expect(result).toEqual({ ok: true, ...presigned })
  })

  it("rejects an unsupported content type before calling the API", async () => {
    const result = await presignRecipeImageUploadAction("application/pdf", 1024)
    expect(result).toEqual({
      ok: false,
      error: "File must be a jpeg, png, webp, or gif photo.",
    })
    expect(mockPresignRecipeImageUpload).not.toHaveBeenCalled()
  })

  it("rejects raw image/heic as a defense-in-depth backstop (the client converts HEIC to JPEG before calling this)", async () => {
    const result = await presignRecipeImageUploadAction("image/heic", 1024)
    expect(result).toEqual({
      ok: false,
      error: "File must be a jpeg, png, webp, or gif photo.",
    })
    expect(mockPresignRecipeImageUpload).not.toHaveBeenCalled()
  })

  it("returns the API error message when presigning fails", async () => {
    const err = Object.assign(new Error("API 400"), { code: "400" })
    mockPresignRecipeImageUpload.mockRejectedValueOnce(err)

    const result = await presignRecipeImageUploadAction("image/jpeg", 1024)
    expect(result).toEqual({ ok: false, error: "API 400" })
  })
})

describe("attachRecipeImageAction", () => {
  it("returns { ok: true } and calls updateRecipeImage with the id and key", async () => {
    mockUpdateRecipeImage.mockResolvedValueOnce({ id: 7 } as Recipe)

    const result = await attachRecipeImageAction(7, "recipes/abc-123.jpg")
    expect(result).toEqual({ ok: true })
    expect(mockUpdateRecipeImage).toHaveBeenCalledWith(7, "recipes/abc-123.jpg")
  })

  it("returns { ok: false } without throwing when updateRecipeImage fails", async () => {
    mockUpdateRecipeImage.mockRejectedValueOnce(new Error("API 500"))

    const result = await attachRecipeImageAction(7, "recipes/abc-123.jpg")
    expect(result).toEqual({ ok: false })
  })
})

describe("deleteRecipeImageAction", () => {
  it("calls deleteRecipeImage with the given value", async () => {
    mockDeleteRecipeImage.mockResolvedValueOnce(undefined)

    await deleteRecipeImageAction("recipes/abc-123.jpg")
    expect(mockDeleteRecipeImage).toHaveBeenCalledWith("recipes/abc-123.jpg")
  })

  it("does not throw when deleteRecipeImage fails", async () => {
    mockDeleteRecipeImage.mockRejectedValueOnce(new Error("API 500"))

    await expect(deleteRecipeImageAction("recipes/abc-123.jpg")).resolves.toBeUndefined()
  })
})

describe("importRecipeFromUrlAction", () => {
  const apiError = (status: string, message: string, errorCode?: string) =>
    Object.assign(new Error(message), { code: status, errorCode })

  const preview: RecipeImportPreview = {
    recipe: { name: "Tomato Soup" },
    source: {
      sourceUrl: "https://www.seriouseats.com/tomato-soup",
      originalAuthor: null,
      originalIngredientLines: [],
      originalYield: null,
      recipeCount: 1,
    },
    warnings: [],
  }

  it("returns the preview for a trimmed https url", async () => {
    mockImportRecipeFromUrl.mockResolvedValueOnce(preview)

    const result = await importRecipeFromUrlAction("  https://www.seriouseats.com/tomato-soup  ")

    expect(mockImportRecipeFromUrl).toHaveBeenCalledWith("https://www.seriouseats.com/tomato-soup")
    expect(result).toEqual({ ok: true, preview })
  })

  it.each(["", "   ", "not a url", "http://example.com/recipe", "ftp://example.com"])(
    "rejects %j locally without calling the API",
    async (url) => {
      const result = await importRecipeFromUrlAction(url)

      expect(mockImportRecipeFromUrl).not.toHaveBeenCalled()
      expect(result).toEqual({
        ok: false,
        error: "Enter a full recipe link that starts with https://",
        code: "INVALID_URL",
      })
    },
  )

  it("preserves the backend error code and safe message", async () => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(
      apiError("400", "That site isn't supported for import yet.", "SOURCE_NOT_ALLOWED"),
    )

    const result = await importRecipeFromUrlAction("https://example.com/recipe")

    expect(result).toEqual({
      ok: false,
      error: "That site isn't supported for import yet.",
      code: "SOURCE_NOT_ALLOWED",
    })
  })

  it("asks the user to wait when rate limited", async () => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(apiError("429", "Too Many Requests"))

    const result = await importRecipeFromUrlAction("https://example.com/recipe")

    expect(result).toEqual({
      ok: false,
      error: "Too many imports right now. Please wait a minute and try again.",
      code: undefined,
    })
  })

  it("passes through a client error message that has no import code", async () => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(
      apiError("422", "url must be 2048 characters or fewer."),
    )

    const result = await importRecipeFromUrlAction("https://example.com/recipe")

    expect(result).toEqual({
      ok: false,
      error: "url must be 2048 characters or fewer.",
      code: undefined,
    })
  })

  it("drops an error code that is not part of the import contract", async () => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(apiError("400", "Odd failure", "SOMETHING_NEW"))

    const result = await importRecipeFromUrlAction("https://example.com/recipe")

    expect(result).toEqual({ ok: false, error: "Odd failure", code: undefined })
  })

  it("logs only the hostname, not the full submitted url", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {})
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    mockImportRecipeFromUrl.mockRejectedValueOnce(apiError("400", "Nope", "FETCH_FAILED"))

    await importRecipeFromUrlAction("https://example.com/recipe?token=secret-123")

    const logged = JSON.stringify([...log.mock.calls, ...error.mock.calls])
    expect(logged).toContain("example.com")
    expect(logged).not.toContain("secret-123")
    log.mockRestore()
    error.mockRestore()
  })

  it.each([
    ["server errors", apiError("500", "Internal server error")],
    ["bad gateways", apiError("502", "Bad gateway")],
    ["authorization failures", apiError("401", "Invalid API key")],
    ["forbidden responses", apiError("403", "Forbidden")],
    ["network failures", new Error("fetch failed")],
    ["a thrown null", null],
    ["a thrown string", "boom"],
  ])("hides details of %s", async (_, err) => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(err)

    const result = await importRecipeFromUrlAction("https://example.com/recipe")

    expect(result).toMatchObject({
      ok: false,
      error: "We couldn't import that recipe right now. Please try again.",
    })
  })
})

describe("user permission errors on writes", () => {
  const userError = (status: string, errorCode: string) =>
    Object.assign(new Error("API error"), { code: status, errorCode })

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("asks the user to sign in again when saving a new recipe needs sign-in", async () => {
    mockAddRecipe.mockRejectedValueOnce(userError("401", "SIGN_IN_REQUIRED"))

    expect(await addRecipeAction({ name: "Soup" } as SaveRecipeRequest)).toEqual({
      ok: false,
      error: SIGN_IN_AGAIN_MESSAGE,
    })
  })

  it("explains that only the owner can edit when an update is forbidden", async () => {
    mockUpdateRecipe.mockRejectedValueOnce(userError("403", "NOT_RECIPE_OWNER"))

    expect(await updateRecipeAction(4, { name: "Soup" } as EditRecipeRequest)).toEqual({
      ok: false,
      error: NOT_RECIPE_OWNER_MESSAGE,
    })
  })

  it("asks the user to sign in again when an expired token blocks an image upload", async () => {
    mockPresignRecipeImageUpload.mockRejectedValueOnce(userError("401", "INVALID_USER_TOKEN"))

    expect(await presignRecipeImageUploadAction("image/jpeg", 1000)).toEqual({
      ok: false,
      error: SIGN_IN_AGAIN_MESSAGE,
    })
  })

  it("asks the user to sign in again when importing needs sign-in", async () => {
    mockImportRecipeFromUrl.mockRejectedValueOnce(userError("401", "SIGN_IN_REQUIRED"))

    expect(await importRecipeFromUrlAction("https://example.com/recipe")).toMatchObject({
      ok: false,
      error: SIGN_IN_AGAIN_MESSAGE,
    })
  })
})
