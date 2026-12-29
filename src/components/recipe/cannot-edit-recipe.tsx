import Link from "next/link"
import { Button } from "@/components/ui/button"
import { NOT_RECIPE_OWNER_MESSAGE } from "@/lib/write-error-message"

export const CannotEditRecipe = ({ recipeHref }: { recipeHref: string }) => (
  <div className="mx-auto max-w-sm px-4 py-16">
    <h1 className="font-heading text-2xl font-semibold text-foreground">Can&apos;t edit recipe</h1>
    <p role="alert" className="mt-3 text-base leading-relaxed text-muted-foreground">
      {NOT_RECIPE_OWNER_MESSAGE}
    </p>
    <Button
      render={<Link href={recipeHref} />}
      nativeButton={false}
      size="lg"
      className="mt-8 h-12 w-full text-base"
    >
      Back to recipe
    </Button>
  </div>
)
