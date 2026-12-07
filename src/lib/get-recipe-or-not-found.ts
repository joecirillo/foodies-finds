import "server-only"
import { notFound } from "next/navigation"
import { getRecipe } from "@/lib/api"
import type { Recipe } from "@/types/recipe"

export const getRecipeOrNotFound = async (slug: string): Promise<Recipe> => {
  try {
    return await getRecipe(slug)
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "404") notFound()
    throw err
  }
}
