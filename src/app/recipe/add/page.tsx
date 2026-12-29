import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { isServerActionRequest } from "@/lib/is-server-action-request"
import { getSignedInUserId } from "@/lib/viewer"
import { signInPath } from "@/lib/sign-in-path"
import { AddRecipe } from "./add-recipe"

export const metadata: Metadata = {
  title: "New Recipe",
}

const NewRecipePage = async () => {
  const keepOpenForm = await isServerActionRequest()
  if (!keepOpenForm && !(await getSignedInUserId())) redirect(signInPath("/recipe/add"))

  return <AddRecipe />
}

export default NewRecipePage
