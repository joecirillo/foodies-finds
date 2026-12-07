import type { Recipe } from "@/types/recipe"
import type { Viewer } from "@/types/user"

export const canEditRecipe = (recipe: Pick<Recipe, "ownerUserId">, viewer: Viewer | null) =>
  !!viewer && (viewer.isAdmin || (recipe.ownerUserId !== null && recipe.ownerUserId === viewer.id))
