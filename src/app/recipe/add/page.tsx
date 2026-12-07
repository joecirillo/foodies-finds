import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { getSignedInUserId } from "@/lib/viewer"
import { AddRecipe } from "./add-recipe"

export const metadata: Metadata = {
  title: "New Recipe",
}

const NewRecipePage = async () => {
  if (!(await getSignedInUserId())) redirect("/sign-in?next=%2Frecipe%2Fadd")
  return <AddRecipe />
}

export default NewRecipePage
