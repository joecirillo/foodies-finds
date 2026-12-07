import "server-only"
import { apiError, isApiError } from "@/lib/api-error"
import { currentAccessToken } from "@/lib/supabase/access-token"
import type { UserProfile } from "@/types/user"
import type {
  ApiResponse,
  Recipe,
  SaveRecipeRequest,
  EditRecipeRequest,
  RecipeSearchResult,
  RecipeListPage,
  Cuisine,
  Ingredient,
  Tag,
  Unit,
  PresignedImageUpload,
  RecipeImportPreview,
} from "@/types/recipe"

type FetchOptions = { revalidate?: number | false; tags?: string[] }

// Only writes carry the user's token: reads stay anonymous so the shared fetch cache keeps working.
const userAuthHeader = async (): Promise<Record<string, string>> => {
  const token = await currentAccessToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function apiFetchEnvelope<T>(
  path: string,
  { revalidate = 60, tags }: FetchOptions = {},
): Promise<ApiResponse<T>> {
  const res = await fetch(`${process.env.API_URL}${path}`, {
    headers: {
      "x-api-key": process.env.API_KEY ?? "",
    },
    next: { revalidate, tags },
  })

  if (!res.ok) throw await apiError(res)

  return res.json()
}

async function apiFetch<T>(path: string, options?: FetchOptions): Promise<T> {
  const body = await apiFetchEnvelope<T>(path, options)
  return body.data
}

async function apiPost<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${process.env.API_URL}${path}`, {
    method: "POST",
    headers: {
      "x-api-key": process.env.API_KEY ?? "",
      "Content-Type": "application/json",
      ...(await userAuthHeader()),
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) throw await apiError(res)

  const body: ApiResponse<T> = await res.json()
  return body.data
}

export const getRecipe = (id: number | string) => apiFetch<Recipe>(`/recipes/${id}`)

export const getRandomRecipe = async (options?: FetchOptions): Promise<Recipe | null> => {
  try {
    return await apiFetch<Recipe>("/recipes/random", options)
  } catch (err) {
    if (isApiError(err) && err.code === "404") return null
    throw err
  }
}

export const RECIPES_LIST_TAG = "recipes-list"

export const listRecipes = async (cursor?: string): Promise<RecipeListPage> => {
  const path = cursor === undefined ? "/recipes" : `/recipes?cursor=${encodeURIComponent(cursor)}`
  const body = await apiFetchEnvelope<RecipeSearchResult[]>(path, { tags: [RECIPES_LIST_TAG] })
  return { recipes: body.data, nextCursor: body.meta?.pagination?.nextCursor ?? null }
}

async function apiPatch<T>(path: string, payload: unknown): Promise<T> {
  const res = await fetch(`${process.env.API_URL}${path}`, {
    method: "PATCH",
    headers: {
      "x-api-key": process.env.API_KEY ?? "",
      "Content-Type": "application/json",
      ...(await userAuthHeader()),
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) throw await apiError(res)

  const body: ApiResponse<T> = await res.json()
  return body.data
}

export const addRecipe = (payload: SaveRecipeRequest) => apiPost<Recipe>("/recipes", payload)

export const updateRecipe = (id: number | string, payload: EditRecipeRequest) =>
  apiPatch<Recipe>(`/recipes/${id}`, payload)

export const updateRecipeImage = (id: number | string, imageUrl: string | null) =>
  apiPatch<Recipe>(`/recipes/${id}`, { imageUrl })

export const searchCuisines = (query: string) =>
  apiFetch<Cuisine[]>(`/cuisines?query=${encodeURIComponent(query)}`)

export const searchIngredients = (query: string) =>
  apiFetch<Ingredient[]>(`/ingredients?query=${encodeURIComponent(query)}`)

export const searchTags = (query: string) =>
  apiFetch<Tag[]>(`/tags?query=${encodeURIComponent(query)}`)

export const listUnits = () => apiFetch<Unit[]>("/units", { revalidate: 3600 })

export const importRecipeFromUrl = (url: string) =>
  apiPost<RecipeImportPreview>("/recipes/import-preview", { url })

export const presignRecipeImageUpload = (contentType: string, contentLength: number) =>
  apiPost<PresignedImageUpload>("/recipes/images/presign", { contentType, contentLength })

// R2 image keys look like "recipes/<uuid>.jpg"; recipe.imageUrl may be that bare key or a full
// URL (recipe-api resolves stored keys to a full URL on read). Accept either: an already-bare
// key round-trips unchanged since it isn't a parseable URL.
function toImageKey(imageUrlOrKey: string): string {
  try {
    return new URL(imageUrlOrKey).pathname.replace(/^\//, "")
  } catch {
    return imageUrlOrKey
  }
}

export const deleteRecipeImage = async (imageUrlOrKey: string): Promise<void> => {
  const key = toImageKey(imageUrlOrKey)
  const res = await fetch(`${process.env.API_URL}/recipes/images?key=${encodeURIComponent(key)}`, {
    method: "DELETE",
    headers: { "x-api-key": process.env.API_KEY ?? "", ...(await userAuthHeader()) },
  })

  if (!res.ok) throw await apiError(res)
}

const PROVISION_TIMEOUT_MS = 5_000

export const provisionCurrentUser = async (
  accessToken: string,
  displayName?: string,
): Promise<void> => {
  const res = await fetch(`${process.env.API_URL}/users/me`, {
    method: "PUT",
    headers: {
      "x-api-key": process.env.API_KEY ?? "",
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(displayName ? { displayName } : {}),
    signal: AbortSignal.timeout(PROVISION_TIMEOUT_MS),
  })

  if (!res.ok) throw await apiError(res)
}

export const getCurrentUserProfile = async (): Promise<UserProfile | null> => {
  const res = await fetch(`${process.env.API_URL}/users/me`, {
    headers: { "x-api-key": process.env.API_KEY ?? "", ...(await userAuthHeader()) },
    cache: "no-store",
  })

  if (res.status === 404) return null
  if (!res.ok) throw await apiError(res)

  const body: ApiResponse<UserProfile> = await res.json()
  return body.data
}

export const filterRecipes = async (params: {
  name?: string
  cuisineId?: number
  tagId?: number
  ingredientId?: number
}): Promise<RecipeSearchResult[]> => {
  const qs = new URLSearchParams()
  if (params.name) qs.set("name", params.name)
  if (params.cuisineId) qs.set("cuisineId", String(params.cuisineId))
  if (params.tagId) qs.set("tagId", String(params.tagId))
  if (params.ingredientId) qs.set("ingredientId", String(params.ingredientId))

  const res = await fetch(`${process.env.API_URL}/recipes?${qs}`, {
    headers: { "x-api-key": process.env.API_KEY ?? "" },
    cache: "no-store",
  })

  if (!res.ok) throw await apiError(res)

  const body: ApiResponse<RecipeSearchResult[]> = await res.json()
  return body.data
}
