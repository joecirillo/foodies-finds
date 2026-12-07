import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { getRecipe } from "@/lib/api"
import { canEditRecipe } from "@/lib/recipe-permissions"
import { getViewer } from "@/lib/viewer"
import { CannotEditRecipe } from "@/components/recipe/cannot-edit-recipe"
import { EditRecipeForm } from "./edit-recipe-form"
import type { Recipe } from "@/types/recipe"

export const metadata: Metadata = {
  title: "Edit Recipe",
}

const EditRecipePage = async (props: PageProps<"/recipe/[slug]/edit">) => {
  const { slug } = await props.params

  const viewer = await getViewer()
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(`/recipe/${slug}/edit`)}`)

  let recipe: Recipe
  try {
    recipe = await getRecipe(slug)
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === "404") notFound()
    throw err
  }

  if (!canEditRecipe(recipe, viewer)) return <CannotEditRecipe recipeHref={`/recipe/${slug}`} />

  return <EditRecipeForm recipe={recipe} />
}

export default EditRecipePage
