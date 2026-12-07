import type { Recipe } from "@/types/recipe"
import type { Viewer } from "@/types/user"

// Mirrors recipe-api's owner-or-admin rule; recipes with no owner are admin-only.
export const canEditRecipe = (recipe: Pick<Recipe, "ownerUserId">, viewer: Viewer | null) =>
  !!viewer && (viewer.isAdmin || (recipe.ownerUserId !== null && recipe.ownerUserId === viewer.id))
