// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { EditRecipeForm } from "./edit-recipe-form"
import type { Recipe } from "@/types/recipe"

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
}))

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))

vi.mock("@/app/actions/recipe", () => ({
  updateRecipeAction: vi.fn(),
  presignRecipeImageUploadAction: vi.fn(),
  deleteRecipeImageAction: vi.fn(),
}))

vi.mock("heic-to", () => ({
  isHeic: vi.fn(),
  heicTo: vi.fn(),
}))

vi.mock("browser-image-compression", () => ({
  default: vi.fn(),
}))

import { useRouter } from "next/navigation"
import {
  updateRecipeAction,
  presignRecipeImageUploadAction,
  deleteRecipeImageAction,
} from "@/app/actions/recipe"
import { isHeic, heicTo } from "heic-to"
import imageCompression from "browser-image-compression"

const mockUseRouter = vi.mocked(useRouter)
const mockUpdateRecipeAction = vi.mocked(updateRecipeAction)
const mockPresignRecipeImageUploadAction = vi.mocked(presignRecipeImageUploadAction)
const mockDeleteRecipeImageAction = vi.mocked(deleteRecipeImageAction)
const mockIsHeic = vi.mocked(isHeic)
const mockHeicTo = vi.mocked(heicTo)
const mockImageCompression = vi.mocked(imageCompression)

const renameRecipe = () =>
  fireEvent.change(screen.getByDisplayValue("Spaghetti Bolognese"), {
    target: { value: "Spaghetti Ragu" },
  })

const baseRecipe: Recipe = {
  id: 1,
  name: "Spaghetti Bolognese",
  description: "A hearty Italian classic",
  calories: 600,
  servings: 4,
  cookingTime: 30,
  preparationTime: 15,
  cuisine: { id: 1, name: "Italian" },
  tags: [{ id: 1, name: "pasta" }],
  author: "Chef Joe",
  ingredients: [
    {
      id: 1,
      name: "Spaghetti",
      quantity: 200,
      notes: null,
      unitId: null,
      unitName: null,
      abbreviation: null,
    },
  ],
  steps: [{ stepId: 1, stepNumber: 1, description: "Boil the pasta", tip: null }],
  imageUrl: null,
  sourceUrl: null,
  ownerUserId: null,
  createdAt: "2024-01-01",
  updatedAt: "2024-01-01",
}

window.HTMLElement.prototype.scrollIntoView = vi.fn()

let mockPush: ReturnType<typeof vi.fn>
let mockRefresh: ReturnType<typeof vi.fn>

beforeEach(() => {
  mockPush = vi.fn()
  mockRefresh = vi.fn()
  mockUseRouter.mockReturnValue({
    push: mockPush,
    refresh: mockRefresh,
    back: vi.fn(),
    forward: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  } as ReturnType<typeof useRouter>)
  mockUpdateRecipeAction.mockReset()
  mockPresignRecipeImageUploadAction.mockReset()
  mockDeleteRecipeImageAction.mockReset()
  mockIsHeic.mockReset().mockResolvedValue(false)
  mockHeicTo.mockReset()
  mockImageCompression
    .mockReset()
    .mockImplementation(async (file) => new File([file], "photo.webp", { type: "image/webp" }))

  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    }),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("EditRecipeForm", () => {
  describe("initial render", () => {
    it("pre-populates the name field", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByDisplayValue("Spaghetti Bolognese")).toBeInTheDocument()
    })

    it("pre-populates numeric fields", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByDisplayValue("15")).toBeInTheDocument() // prep time
      expect(screen.getByDisplayValue("30")).toBeInTheDocument() // cook time
    })

    it("renders the existing cuisine as a chip", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByText("Italian")).toBeInTheDocument()
    })

    it("renders existing tags as chips", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByText("pasta")).toBeInTheDocument()
    })

    it("renders pre-populated ingredient rows", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByText("Ingredient 1")).toBeInTheDocument()
      expect(screen.getByDisplayValue("Spaghetti")).toBeInTheDocument()
    })

    it("renders pre-populated step rows", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.getByDisplayValue("Boil the pasta")).toBeInTheDocument()
    })
  })

  describe("validation", () => {
    it("shows error when name is empty", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.clear(screen.getByDisplayValue("Spaghetti Bolognese"))
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(screen.getByText("Recipe name is required", { selector: "li" })).toBeInTheDocument()
    })

    it("shows error when prep time is empty", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.clear(screen.getByDisplayValue("15"))
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(
        screen.getByText("Preparation time must be at least 1 minute", { selector: "li" }),
      ).toBeInTheDocument()
    })

    it("shows error when prep time is less than 1", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      const prepInput = screen.getByDisplayValue("15")
      await user.clear(prepInput)
      await user.type(prepInput, "0")
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(
        screen.getByText("Preparation time must be at least 1 minute", { selector: "li" }),
      ).toBeInTheDocument()
    })

    it("shows error when no valid ingredients exist", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={{ ...baseRecipe, ingredients: [] }} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(
        screen.getByText("At least one named ingredient is required", {
          selector: "li",
        }),
      ).toBeInTheDocument()
    })

    it("shows error when no valid steps exist", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={{ ...baseRecipe, steps: [] }} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(
        screen.getByText("At least one step with a description is required", { selector: "li" }),
      ).toBeInTheDocument()
    })

    it("does not call updateRecipeAction when validation fails", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.clear(screen.getByDisplayValue("Spaghetti Bolognese"))
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
    })
  })

  describe("submission", () => {
    it("disables both Save buttons until a field changes", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)

      const saveButtons = screen.getAllByRole("button", { name: "Save Changes" })
      expect(saveButtons).toHaveLength(2)
      saveButtons.forEach((button) => expect(button).toBeDisabled())

      renameRecipe()

      saveButtons.forEach((button) => expect(button).toBeEnabled())
    })

    it("disables Save again when a change is reverted", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      fireEvent.change(screen.getByDisplayValue("Spaghetti Ragu"), {
        target: { value: "Spaghetti Bolognese" },
      })

      screen
        .getAllByRole("button", { name: "Save Changes" })
        .forEach((button) => expect(button).toBeDisabled())
    })

    it("treats whitespace-only edits as unchanged", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)

      fireEvent.change(screen.getByDisplayValue("Spaghetti Bolognese"), {
        target: { value: "  Spaghetti Bolognese  " },
      })

      expect(screen.getAllByRole("button", { name: "Save Changes" })[0]).toBeDisabled()
    })

    it("sends only the changed field", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, { name: "Spaghetti Ragu" })
      })
    })

    it("sends only the name field when only the name is changed", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      const nameInput = screen.getByDisplayValue("Spaghetti Bolognese")
      await user.clear(nameInput)
      await user.type(nameInput, "Spaghetti Carbonara")
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, { name: "Spaghetti Carbonara" })
      })
    })

    it("omits ingredients and steps from the diff when only an unrelated field changed", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      const nameInput = screen.getByDisplayValue("Spaghetti Bolognese")
      await user.clear(nameInput)
      await user.type(nameInput, "Spaghetti Carbonara")
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      const [, payload] = mockUpdateRecipeAction.mock.calls[0]
      expect(payload).not.toHaveProperty("ingredients")
      expect(payload).not.toHaveProperty("steps")
    })

    it("redirects to the recipe page on success", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/recipe/1")
      })
      // updateRecipeAction already revalidates the destination path server-side,
      // so a client-side refresh here is unnecessary and previously raced the push.
      expect(mockRefresh).not.toHaveBeenCalled()
    })

    it("re-enables Save if navigation is still pending 5s after a successful save", async () => {
      vi.useFakeTimers()
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      fireEvent.click(screen.getAllByText("Save Changes")[0])
      await act(() => vi.advanceTimersByTimeAsync(0))

      expect(mockPush).toHaveBeenCalledWith("/recipe/1")
      expect(screen.getAllByText("Saving…")[0]).toBeInTheDocument()

      await act(() => vi.advanceTimersByTimeAsync(5000))

      expect(screen.getAllByText("Save Changes")[0]).toBeInTheDocument()
    })

    it("ignores a second Save click after the backstop re-enables the button", async () => {
      vi.useFakeTimers()
      mockUpdateRecipeAction.mockResolvedValue({ ok: true, id: 1 })
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      fireEvent.click(screen.getAllByText("Save Changes")[0])
      await act(() => vi.advanceTimersByTimeAsync(5000))

      expect(mockUpdateRecipeAction).toHaveBeenCalledTimes(1)

      fireEvent.click(screen.getAllByText("Save Changes")[0])
      await act(() => vi.advanceTimersByTimeAsync(0))

      expect(mockUpdateRecipeAction).toHaveBeenCalledTimes(1)
    })

    it("shows the error message returned by the action on failure", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({
        ok: false,
        error: "Something went wrong on the server",
      })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(screen.getByText("Something went wrong on the server")).toBeInTheDocument()
      })
    })

    it("does not redirect when the action fails", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({
        ok: false,
        error: "Error",
      })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      expect(mockPush).not.toHaveBeenCalled()
    })

    it("title-cases ingredient names in the submitted payload", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      const recipe: Recipe = {
        ...baseRecipe,
        ingredients: [
          {
            id: 1,
            name: "extra-virgin olive oil",
            quantity: 200,
            notes: null,
            unitId: null,
            unitName: null,
            abbreviation: null,
          },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(
          1,
          expect.objectContaining({
            ingredients: [expect.objectContaining({ name: "Extra-Virgin Olive Oil" })],
          }),
        )
      })
    })

    it("sends 0 for calories when the field is cleared", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.clear(screen.getByDisplayValue("600"))
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, { calories: 0 })
      })
    })

    it("applies sentence case to step descriptions in the submitted payload", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [{ stepId: 1, stepNumber: 1, description: "boil the pasta", tip: null }],
      }
      render(<EditRecipeForm recipe={recipe} />)

      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(
          1,
          expect.objectContaining({
            steps: [expect.objectContaining({ description: "Boil the pasta" })],
          }),
        )
      })
    })
  })

  describe("image upload", () => {
    const PRESIGNED = {
      ok: true as const,
      uploadUrl: "https://account.r2.cloudflarestorage.com/signed",
      key: "recipes/new-456.jpg",
      imageUrl: "https://cdn.foodiesfinds.com/recipes/new-456.jpg",
    }

    function stubFetch(putOk: boolean) {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockImplementation((url: string, init?: RequestInit) => {
          if (url === PRESIGNED.uploadUrl && init?.method === "PUT") {
            return Promise.resolve({ ok: putOk, status: putOk ? 200 : 500 })
          }
          return Promise.resolve({ ok: true, json: () => Promise.resolve([]) })
        }),
      )
    }

    async function selectImageFile(user: ReturnType<typeof userEvent.setup>) {
      const file = new File(["fake-image"], "photo.jpg", { type: "image/jpeg" })
      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      await user.upload(input, file)
    }

    it("shows a current-photo label without leaking the CDN url", () => {
      const imageUrl = "https://cdn.foodiesfinds.com/recipes/existing-123.jpg"
      render(<EditRecipeForm recipe={{ ...baseRecipe, imageUrl }} />)

      expect(screen.getByText("Current photo attached")).toBeInTheDocument()
      expect(screen.queryByText(imageUrl)).not.toBeInTheDocument()
      expect(document.body.textContent).not.toContain(imageUrl)
    })

    it("presigns and uploads to R2 before submitting the new image key", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockPresignRecipeImageUploadAction).toHaveBeenCalledWith(
          "image/webp",
          expect.any(Number),
        )
      })
      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ imageUrl: PRESIGNED.key }),
        )
      })
    })

    it("deletes the old image once the recipe is updated with a new one", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      const recipe = { ...baseRecipe, imageUrl: "https://cdn.foodiesfinds.com/recipes/old-123.jpg" }
      render(<EditRecipeForm recipe={recipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockDeleteRecipeImageAction).toHaveBeenCalledWith(
          "https://cdn.foodiesfinds.com/recipes/old-123.jpg",
        )
      })
    })

    it("does not ask R2 to delete an imported image hosted by another site", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      const recipe = { ...baseRecipe, imageUrl: "https://images.seriouseats.com/soup.jpg" }
      render(<EditRecipeForm recipe={recipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockUpdateRecipeAction).toHaveBeenCalledWith(
          1,
          expect.objectContaining({ imageUrl: PRESIGNED.key }),
        )
      })
      expect(mockDeleteRecipeImageAction).not.toHaveBeenCalled()
    })

    it("does not delete anything when there was no previous image", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      expect(mockDeleteRecipeImageAction).not.toHaveBeenCalled()
    })

    it("shows an error and does not submit when presigning fails", async () => {
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce({ ok: false, error: "boom" })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(screen.getByText("boom", { selector: "p" })).toBeInTheDocument()
      })
      expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
    })

    it("shows an error and rolls back the upload when the PUT to R2 fails", async () => {
      stubFetch(false)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(screen.getByText("Image upload failed (500)", { selector: "p" })).toBeInTheDocument()
      })
      expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
    })

    it("rolls back the new upload when the recipe update fails", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: false, error: "Error" })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await selectImageFile(user)
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockDeleteRecipeImageAction).toHaveBeenCalledWith(PRESIGNED.key)
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it("does not call the presign action when no new image is selected", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      expect(mockPresignRecipeImageUploadAction).not.toHaveBeenCalled()
    })

    it("converts a HEIC photo to JPEG at selection and uploads the converted file", async () => {
      stubFetch(true)
      mockPresignRecipeImageUploadAction.mockResolvedValueOnce(PRESIGNED)
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      mockIsHeic.mockResolvedValueOnce(true)
      const convertedBlob = new Blob(["converted-jpeg"], { type: "image/jpeg" })
      mockHeicTo.mockResolvedValueOnce(convertedBlob)

      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      // userEvent.upload enforces the input's accept filter like a real OS picker would;
      // fireEvent bypasses that so the test isn't coupled to that filtering.
      const file = new File(["fake-heic"], "photo.heic", { type: "image/heic" })
      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      fireEvent.change(input, { target: { files: [file] } })

      await waitFor(() => {
        expect(screen.getByText("photo.webp")).toBeInTheDocument()
      })

      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => {
        expect(mockPresignRecipeImageUploadAction).toHaveBeenCalledWith(
          "image/webp",
          convertedBlob.size,
        )
      })
    })

    it("shows an error and never presigns when HEIC conversion fails", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      mockIsHeic.mockResolvedValueOnce(true)
      mockHeicTo.mockRejectedValueOnce(new Error("decode failed"))

      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      const file = new File(["fake-heic"], "photo.heic", { type: "image/heic" })
      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      fireEvent.change(input, { target: { files: [file] } })

      expect(
        await screen.findByText("Couldn't process that photo — please try a different one.", {
          selector: "p",
        }),
      ).toBeInTheDocument()

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      expect(mockPresignRecipeImageUploadAction).not.toHaveBeenCalled()
    })

    it("rejects an unsupported file type at selection and never presigns it", async () => {
      mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      const file = new File(["fake-pdf"], "recipe.pdf", { type: "application/pdf" })
      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      fireEvent.change(input, { target: { files: [file] } })

      expect(
        await screen.findByText("File must be a jpeg, png, webp, or gif photo.", { selector: "p" }),
      ).toBeInTheDocument()

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      await waitFor(() => expect(mockUpdateRecipeAction).toHaveBeenCalled())
      expect(mockPresignRecipeImageUploadAction).not.toHaveBeenCalled()
    })
  })

  describe("ingredients", () => {
    it("adds a new ingredient row when 'Add Ingredient' is clicked", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      expect(screen.getByText("Ingredient 1")).toBeInTheDocument()
      expect(screen.queryByText("Ingredient 2")).not.toBeInTheDocument()

      await user.click(screen.getByText("Add Ingredient"))

      expect(screen.getByText("Ingredient 2")).toBeInTheDocument()
    })

    it("removes an ingredient row when the remove button is clicked", async () => {
      const user = userEvent.setup()
      const recipe: Recipe = {
        ...baseRecipe,
        ingredients: [
          ...baseRecipe.ingredients,
          {
            id: 2,
            name: "salt",
            quantity: 1,
            notes: null,
            unitId: null,
            unitName: null,
            abbreviation: null,
          },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      expect(screen.getByText("Ingredient 2")).toBeInTheDocument()

      const removeButtons = screen.getAllByLabelText("Remove ingredient")
      await user.click(removeButtons[0])

      expect(screen.queryByText("Ingredient 2")).not.toBeInTheDocument()
    })

    it("does not show remove button when only one ingredient exists", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.queryByLabelText("Remove ingredient")).not.toBeInTheDocument()
    })
  })

  describe("steps", () => {
    it("adds a new step when 'Add Step' is clicked", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      expect(screen.getAllByPlaceholderText("Describe this step…")).toHaveLength(1)

      await user.click(screen.getByText("Add Step"))

      expect(screen.getAllByPlaceholderText("Describe this step…")).toHaveLength(2)
    })

    it("removes a step when the remove button is clicked", async () => {
      const user = userEvent.setup()
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [
          ...baseRecipe.steps,
          { stepId: 2, stepNumber: 2, description: "Add the sauce", tip: null },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      expect(screen.getAllByPlaceholderText("Describe this step…")).toHaveLength(2)

      const removeButtons = screen.getAllByLabelText("Remove step")
      await user.click(removeButtons[0])

      expect(screen.getAllByPlaceholderText("Describe this step…")).toHaveLength(1)
    })

    it("does not show remove button when only one step exists", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)
      expect(screen.queryByLabelText("Remove step")).not.toBeInTheDocument()
    })
  })

  describe("long text fields", () => {
    it("renders ingredient notes as a scrollable textarea, not a single-line input", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)

      const notes = screen.getByPlaceholderText("e.g. finely chopped (optional)")
      expect(notes.tagName).toBe("TEXTAREA")
    })

    it("renders step tip as a scrollable textarea, not a single-line input", () => {
      render(<EditRecipeForm recipe={baseRecipe} />)

      const tip = screen.getByPlaceholderText("Tip (optional)")
      expect(tip.tagName).toBe("TEXTAREA")
    })
  })

  describe("step drag reordering", () => {
    it("reorders steps when dragged from first to second position", () => {
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [
          { stepId: 1, stepNumber: 1, description: "Boil the pasta", tip: null },
          { stepId: 2, stepNumber: 2, description: "Add the sauce", tip: null },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      const stepRows = screen
        .getAllByPlaceholderText("Describe this step…")
        .map((el) => el.closest("[draggable]")) as HTMLElement[]

      fireEvent.dragStart(stepRows[0])
      fireEvent.dragOver(stepRows[1])
      fireEvent.drop(stepRows[1])

      const textareas = screen.getAllByPlaceholderText(
        "Describe this step…",
      ) as HTMLTextAreaElement[]
      expect(textareas[0].value).toBe("Add the sauce")
      expect(textareas[1].value).toBe("Boil the pasta")
    })

    it("reorders steps via touch drag on mobile", () => {
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [
          { stepId: 1, stepNumber: 1, description: "Boil the pasta", tip: null },
          { stepId: 2, stepNumber: 2, description: "Add the sauce", tip: null },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      const stepRows = document.querySelectorAll("[data-step-index]")
      Object.defineProperty(document, "elementFromPoint", {
        value: vi.fn().mockReturnValue(stepRows[1]),
        configurable: true,
        writable: true,
      })

      const handle = screen.getAllByLabelText("Drag to reorder step")[0]
      fireEvent(handle, new TouchEvent("touchstart", { bubbles: true }))
      fireEvent(
        handle,
        new TouchEvent("touchmove", {
          bubbles: true,
          touches: [{ clientX: 0, clientY: 100 } as Touch],
        }),
      )
      fireEvent(handle, new TouchEvent("touchend", { bubbles: true }))

      Object.defineProperty(document, "elementFromPoint", { value: undefined, configurable: true })

      const textareas = screen.getAllByPlaceholderText(
        "Describe this step…",
      ) as HTMLTextAreaElement[]
      expect(textareas[0].value).toBe("Add the sauce")
      expect(textareas[1].value).toBe("Boil the pasta")
    })

    it("does not change order when dropped on the same step", () => {
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [
          { stepId: 1, stepNumber: 1, description: "Boil the pasta", tip: null },
          { stepId: 2, stepNumber: 2, description: "Add the sauce", tip: null },
        ],
      }
      render(<EditRecipeForm recipe={recipe} />)

      const stepRows = screen
        .getAllByPlaceholderText("Describe this step…")
        .map((el) => el.closest("[draggable]")) as HTMLElement[]

      fireEvent.dragStart(stepRows[0])
      fireEvent.dragOver(stepRows[0])
      fireEvent.drop(stepRows[0])

      const textareas = screen.getAllByPlaceholderText(
        "Describe this step…",
      ) as HTMLTextAreaElement[]
      expect(textareas[0].value).toBe("Boil the pasta")
      expect(textareas[1].value).toBe("Add the sauce")
    })

    it("only marks a step row draggable while its handle is pressed", () => {
      const recipe: Recipe = {
        ...baseRecipe,
        steps: [{ stepId: 1, stepNumber: 1, description: "Boil the pasta", tip: null }],
      }
      render(<EditRecipeForm recipe={recipe} />)

      const stepRow = screen
        .getByPlaceholderText("Describe this step…")
        .closest("[data-step-index]") as HTMLElement
      const handle = screen.getByLabelText("Drag to reorder step")

      expect(stepRow).toHaveAttribute("draggable", "false")

      fireEvent.mouseDown(handle)
      expect(stepRow).toHaveAttribute("draggable", "true")

      fireEvent.mouseUp(handle)
      expect(stepRow).toHaveAttribute("draggable", "false")
    })
  })

  describe("cuisine", () => {
    it("shows cuisine search input when no cuisine is selected", () => {
      render(<EditRecipeForm recipe={{ ...baseRecipe, cuisine: null }} />)
      expect(screen.getByPlaceholderText("Search cuisines…")).toBeInTheDocument()
    })

    it("removes selected cuisine and shows search input when remove is clicked", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      expect(screen.getByText("Italian")).toBeInTheDocument()

      await user.click(screen.getByLabelText("Remove cuisine"))

      expect(screen.queryByText("Italian")).not.toBeInTheDocument()
      expect(screen.getByPlaceholderText("Search cuisines…")).toBeInTheDocument()
    })

    it("sets a custom cuisine as a chip when Enter is pressed in the cuisine input", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={{ ...baseRecipe, cuisine: null }} />)

      await user.type(screen.getByPlaceholderText("Search cuisines…"), "Guyanese")
      await user.keyboard("{Enter}")

      expect(screen.getByText("Guyanese")).toBeInTheDocument()
      expect(screen.queryByPlaceholderText("Search cuisines…")).not.toBeInTheDocument()
    })

    it("shows error when cuisine is removed and the form is submitted", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.click(screen.getByLabelText("Remove cuisine"))
      await user.click(screen.getAllByText("Save Changes")[0])

      expect(screen.getByText("Cuisine is required", { selector: "li" })).toBeInTheDocument()
      expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
    })
  })

  describe("tags", () => {
    it("removes a tag when its remove button is clicked", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      expect(screen.getByText("pasta")).toBeInTheDocument()

      await user.click(screen.getByLabelText("Remove tag pasta"))

      expect(screen.queryByText("pasta")).not.toBeInTheDocument()
    })

    it("adds a custom tag chip when Enter is pressed in the tag input", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.type(screen.getByPlaceholderText("Search tags…"), "weeknight")
      await user.keyboard("{Enter}")

      expect(screen.getByText("weeknight")).toBeInTheDocument()
    })

    it("does not add a duplicate custom tag", async () => {
      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      await user.type(screen.getByPlaceholderText("Search tags…"), "pasta")
      await user.keyboard("{Enter}")

      expect(screen.getAllByText("pasta")).toHaveLength(1)
    })
  })

  describe("save button loading state", () => {
    it("shows a spinner and disables the button while the recipe is saving", async () => {
      let resolveUpdateRecipe: (value: { ok: true; id: number }) => void = () => {}
      mockUpdateRecipeAction.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveUpdateRecipe = resolve
        }),
      )

      const user = userEvent.setup()
      render(<EditRecipeForm recipe={baseRecipe} />)

      renameRecipe()
      await user.click(screen.getAllByText("Save Changes")[0])

      const savingButtons = screen.getAllByRole("button", { name: /Saving…/ })
      expect(savingButtons).toHaveLength(2)
      for (const button of savingButtons) {
        expect(button).toBeDisabled()
        expect(button.querySelector(".animate-spin")).toBeInTheDocument()
      }

      resolveUpdateRecipe({ ok: true, id: 1 })
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith("/recipe/1")
      })
    })

    it("shows a spinner and 'Processing photo…' on the save button while a HEIC photo is processing", async () => {
      mockIsHeic.mockResolvedValueOnce(true)
      let resolveHeicTo: (value: Blob) => void = () => {}
      mockHeicTo.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveHeicTo = resolve
        }),
      )

      render(<EditRecipeForm recipe={baseRecipe} />)

      const file = new File(["fake-heic"], "photo.heic", { type: "image/heic" })
      const input = document.querySelector('input[type="file"]') as HTMLInputElement
      fireEvent.change(input, { target: { files: [file] } })

      const convertingButtons = await screen.findAllByRole("button", {
        name: /Processing photo…/,
      })
      expect(convertingButtons).toHaveLength(2)
      for (const button of convertingButtons) {
        expect(button).toBeDisabled()
        expect(button.querySelector(".animate-spin")).toBeInTheDocument()
      }

      resolveHeicTo(new Blob(["converted-jpeg"], { type: "image/jpeg" }))
      await waitFor(() => {
        expect(screen.getByText("photo.webp")).toBeInTheDocument()
      })
    })
  })
})

describe("optional ingredient measurements", () => {
  it.each([
    [null, null],
    [2, null],
    [null, 1],
    [2, 1],
  ])("preserves quantity %s and unit %s when an ingredient changes", async (quantity, unitId) => {
    mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
    const user = userEvent.setup()
    render(
      <EditRecipeForm
        recipe={{
          ...baseRecipe,
          ingredients: [{ ...baseRecipe.ingredients[0], quantity, unitId }],
        }}
      />,
    )
    fireEvent.change(screen.getByDisplayValue("Spaghetti"), { target: { value: "Pasta" } })
    await user.click(screen.getAllByText("Save Changes")[0])
    expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, {
      ingredients: [{ id: null, name: "Pasta", quantity, unitId, notes: null }],
    })
  })

  it("sends explicit nulls when existing measurements are cleared", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => [{ id: 1, name: "gram", abbreviation: "g" }],
    } as Response)
    mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
    const user = userEvent.setup()
    render(
      <EditRecipeForm
        recipe={{
          ...baseRecipe,
          ingredients: [{ ...baseRecipe.ingredients[0], unitId: 1 }],
        }}
      />,
    )
    await user.clear(screen.getByLabelText("Ingredient 1 quantity"))
    await user.click(await screen.findByRole("button", { name: "gram (g)" }))
    await user.click(await screen.findByRole("option", { name: "—" }))
    await user.click(screen.getAllByText("Save Changes")[0])
    expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, {
      ingredients: [{ id: null, name: "Spaghetti", quantity: null, unitId: null, notes: null }],
    })
  })

  it.each([0, -2])("rejects supplied quantity %s", async (quantity) => {
    const user = userEvent.setup()
    render(<EditRecipeForm recipe={baseRecipe} />)
    fireEvent.change(screen.getByLabelText("Ingredient 1 quantity"), {
      target: { value: String(quantity) },
    })
    await user.click(screen.getAllByText("Save Changes")[0])
    expect(
      screen.getByText("Quantity must be greater than zero", { selector: "p" }),
    ).toBeInTheDocument()
    expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
  })

  it("shows a stored fractional quantity and keeps Save disabled until it changes", () => {
    render(
      <EditRecipeForm
        recipe={{ ...baseRecipe, ingredients: [{ ...baseRecipe.ingredients[0], quantity: 0.5 }] }}
      />,
    )
    expect(screen.getByLabelText("Ingredient 1 quantity")).toHaveValue("0.5")
    expect(screen.getAllByRole("button", { name: "Save Changes" })[0]).toBeDisabled()
  })

  it("treats a fraction equal to the stored quantity as unchanged", () => {
    render(
      <EditRecipeForm
        recipe={{ ...baseRecipe, ingredients: [{ ...baseRecipe.ingredients[0], quantity: 0.5 }] }}
      />,
    )
    fireEvent.change(screen.getByLabelText("Ingredient 1 quantity"), { target: { value: "1/2" } })
    expect(screen.getAllByRole("button", { name: "Save Changes" })[0]).toBeDisabled()
  })

  it("sends a typed mixed number as a decimal quantity", async () => {
    mockUpdateRecipeAction.mockResolvedValueOnce({ ok: true, id: 1 })
    const user = userEvent.setup()
    render(<EditRecipeForm recipe={baseRecipe} />)
    fireEvent.change(screen.getByLabelText("Ingredient 1 quantity"), {
      target: { value: "1 1/2" },
    })
    await user.click(screen.getAllByText("Save Changes")[0])
    expect(mockUpdateRecipeAction).toHaveBeenCalledWith(1, {
      ingredients: [{ id: null, name: "Spaghetti", quantity: 1.5, unitId: null, notes: null }],
    })
  })

  it("blocks saving an unreadable quantity instead of dropping it", async () => {
    const user = userEvent.setup()
    render(<EditRecipeForm recipe={baseRecipe} />)
    fireEvent.change(screen.getByLabelText("Ingredient 1 quantity"), { target: { value: "abc" } })
    await user.click(screen.getAllByText("Save Changes")[0])
    expect(
      screen.getByText("Enter a number like 2, 0.5 or 1 1/2", { selector: "p" }),
    ).toBeInTheDocument()
    expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
  })

  it("enables Save and shows the error for unreadable text on an unmeasured ingredient", async () => {
    const user = userEvent.setup()
    render(
      <EditRecipeForm
        recipe={{ ...baseRecipe, ingredients: [{ ...baseRecipe.ingredients[0], quantity: null }] }}
      />,
    )
    fireEvent.change(screen.getByLabelText("Ingredient 1 quantity"), {
      target: { value: "a pinch" },
    })
    const save = screen.getAllByRole("button", { name: "Save Changes" })[0]
    expect(save).toBeEnabled()
    await user.click(save)
    expect(
      screen.getByText("Enter a number like 2, 0.5 or 1 1/2", { selector: "p" }),
    ).toBeInTheDocument()
    expect(mockUpdateRecipeAction).not.toHaveBeenCalled()
  })
})
