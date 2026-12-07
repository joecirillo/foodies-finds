import "server-only"
import { notFound } from "next/navigation"
import { getRecipe } from "@/lib/api"
import { isApiError } from "@/lib/api-error"
import type { Recipe } from "@/types/recipe"

export const getRecipeOrNotFound = async (slug: string): Promise<Recipe> => {
  try {
    return await getRecipe(slug)
  } catch (err) {
    if (isApiError(err) && err.code === "404") notFound()
    throw err
  }
}
