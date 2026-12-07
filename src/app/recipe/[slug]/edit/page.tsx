import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getRecipeOrNotFound } from "@/lib/get-recipe-or-not-found"
import { canEditRecipe } from "@/lib/recipe-permissions"
import { getViewer } from "@/lib/viewer"
import { signInPath } from "@/lib/sign-in-path"
import { CannotEditRecipe } from "@/components/recipe/cannot-edit-recipe"
import { EditRecipeForm } from "./edit-recipe-form"

export const metadata: Metadata = {
  title: "Edit Recipe",
}

const EditRecipePage = async (props: PageProps<"/recipe/[slug]/edit">) => {
  const { slug } = await props.params

  const [viewer, recipe] = await Promise.all([getViewer(), getRecipeOrNotFound(slug)])
  if (!viewer) redirect(signInPath(`/recipe/${slug}/edit`))

  if (!canEditRecipe(recipe, viewer)) return <CannotEditRecipe recipeHref={`/recipe/${slug}`} />

  return <EditRecipeForm recipe={recipe} />
}

export default EditRecipePage
