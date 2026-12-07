"use server"

import { revalidatePath, updateTag } from "next/cache"
import {
  addRecipe,
  updateRecipe,
  updateRecipeImage,
  presignRecipeImageUpload,
  deleteRecipeImage,
  importRecipeFromUrl,
  RECIPES_LIST_TAG,
} from "@/lib/api"
import { isApiError, type ApiError } from "@/lib/api-error"
import { isImportErrorCode } from "@/lib/recipe-import/import-error-codes"
import {
  INVALID_IMPORT_URL_MESSAGE,
  RATE_LIMITED_IMPORT_MESSAGE,
  UNEXPECTED_IMPORT_MESSAGE,
} from "@/lib/recipe-import/import-messages"
import { ALLOWED_IMAGE_TYPES, IMAGE_TYPE_ERROR } from "@/lib/upload"
import {
  needsSignInAgain,
  SIGN_IN_AGAIN_MESSAGE,
  writeErrorMessage,
} from "@/lib/write-error-message"
import type {
  SaveRecipeRequest,
  EditRecipeRequest,
  PresignedImageUpload,
  ImportErrorCode,
  RecipeImportPreview,
} from "@/types/recipe"

type ActionResult = { ok: true; id: number } | { ok: false; error: string }
export type ImportRecipeResult =
  | { ok: true; preview: RecipeImportPreview }
  | { ok: false; error: string; code?: ImportErrorCode }
type PresignResult = ({ ok: true } & PresignedImageUpload) | { ok: false; error: string }

export const presignRecipeImageUploadAction = async (
  contentType: string,
  contentLength: number,
): Promise<PresignResult> => {
  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    return { ok: false, error: IMAGE_TYPE_ERROR }
  }
  console.log("Requesting presigned upload URL:", "type:", contentType, "size:", contentLength)

  try {
    const presigned = await presignRecipeImageUpload(contentType, contentLength)
    console.log("Presigned upload URL created:", presigned.key)
    return { ok: true, ...presigned }
  } catch (err) {
    console.error("Failed to presign image upload:", err instanceof Error ? err.message : err)
    return {
      ok: false,
      error: writeErrorMessage(err, "Failed to prepare image upload. Please try again."),
    }
  }
}

// Best-effort: the recipe already exists by the time this runs (create flow), so a failure
// here shouldn't be treated as fatal by the caller — the recipe is saved either way.
export const attachRecipeImageAction = async (
  id: number,
  imageUrl: string,
): Promise<{ ok: boolean }> => {
  try {
    await updateRecipeImage(id, imageUrl)
    console.log("Image attached to recipe:", id, imageUrl)
    return { ok: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to attach image"
    console.error("Failed to attach image to recipe:", id, message)
    return { ok: false }
  }
}

export const deleteRecipeImageAction = async (imageUrlOrKey: string): Promise<void> => {
  console.log("Deleting image:", imageUrlOrKey)
  await deleteRecipeImage(imageUrlOrKey)
    .then(() => console.log("Image deleted successfully:", imageUrlOrKey))
    .catch((err) => {
      const message = err instanceof Error ? err.message : "Failed to delete image"
      console.error("Failed to delete image:", imageUrlOrKey, message)
    })
}

export const addRecipeAction = async (payload: SaveRecipeRequest): Promise<ActionResult> => {
  console.log("Saving new recipe:", payload.name)
  try {
    const result = await addRecipe(payload)
    const id = result?.id
    if (!id) {
      console.error("Recipe save returned no ID:", payload.name)
      return { ok: false, error: "Recipe was saved but no ID was returned" }
    }
    console.log("Recipe saved:", id, payload.name)
    updateTag(RECIPES_LIST_TAG)
    return { ok: true, id }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    const message = err instanceof Error ? err.message : "Failed to save recipe"
    console.error("Failed to save recipe:", payload.name, "code:", code, message)
    return { ok: false, error: writeErrorMessage(err, "Failed to save recipe") }
  }
}

export const updateRecipeAction = async (
  id: number,
  payload: EditRecipeRequest,
): Promise<ActionResult> => {
  const changedFields = Object.keys(payload)
  console.log("Updating recipe:", id, "fields:", changedFields)
  try {
    const result = await updateRecipe(id, payload)
    const resultId = result?.id
    if (!resultId) {
      console.error("Recipe update returned no ID:", id, "fields:", changedFields)
      return { ok: false, error: "Recipe was updated but no ID was returned" }
    }
    console.log("Recipe updated:", resultId, "fields:", changedFields)
    revalidatePath(`/recipe/${resultId}`)
    updateTag(RECIPES_LIST_TAG)
    return { ok: true, id: resultId }
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    const message = err instanceof Error ? err.message : "Failed to update recipe"
    console.error("Failed to update recipe:", id, "fields:", changedFields, "code:", code, message)
    return { ok: false, error: writeErrorMessage(err, "Failed to update recipe") }
  }
}

const STATUSES_WITH_PRIVATE_MESSAGES = new Set(["401", "403"])

const parseHttpsUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === "https:" ? url : null
  } catch {
    return null
  }
}

const hasUserFacingMessage = (err: ApiError) =>
  !!err.code && Number(err.code) < 500 && !STATUSES_WITH_PRIVATE_MESSAGES.has(err.code)

const importFailureMessage = (err: unknown) => {
  if (!isApiError(err)) return UNEXPECTED_IMPORT_MESSAGE
  if (needsSignInAgain(err)) return SIGN_IN_AGAIN_MESSAGE
  if (err.code === "429") return RATE_LIMITED_IMPORT_MESSAGE
  return hasUserFacingMessage(err) ? err.message : UNEXPECTED_IMPORT_MESSAGE
}

export const importRecipeFromUrlAction = async (url: string): Promise<ImportRecipeResult> => {
  const trimmedUrl = url.trim()
  const parsedUrl = parseHttpsUrl(trimmedUrl)
  if (!parsedUrl) {
    return { ok: false, error: INVALID_IMPORT_URL_MESSAGE, code: "INVALID_URL" }
  }

  const host = parsedUrl.hostname
  console.log("Importing recipe preview from:", host)
  try {
    const preview = await importRecipeFromUrl(trimmedUrl)
    console.log("Recipe preview imported from:", host)
    return { ok: true, preview }
  } catch (err) {
    const apiErr = isApiError(err) ? err : null
    console.error(
      "Failed to import recipe preview from:",
      host,
      "code:",
      apiErr?.code,
      apiErr?.errorCode,
      apiErr?.message ?? err,
    )
    return {
      ok: false,
      error: importFailureMessage(err),
      code: isImportErrorCode(apiErr?.errorCode) ? apiErr.errorCode : undefined,
    }
  }
}
