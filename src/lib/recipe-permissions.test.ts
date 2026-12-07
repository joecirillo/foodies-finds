import { describe, it, expect } from "vitest"
import { canEditRecipe } from "./recipe-permissions"

const owner = { id: "owner-id", isAdmin: false }

describe("canEditRecipe", () => {
  it("lets the owner edit", () => {
    expect(canEditRecipe({ ownerUserId: "owner-id" }, owner)).toBe(true)
  })

  it("stops another signed-in user", () => {
    expect(canEditRecipe({ ownerUserId: "owner-id" }, { id: "other", isAdmin: false })).toBe(false)
  })

  it("stops a signed-out visitor", () => {
    expect(canEditRecipe({ ownerUserId: "owner-id" }, null)).toBe(false)
  })

  it("lets an admin edit any recipe, including one with no owner", () => {
    const admin = { id: "admin-id", isAdmin: true }
    expect(canEditRecipe({ ownerUserId: "owner-id" }, admin)).toBe(true)
    expect(canEditRecipe({ ownerUserId: null }, admin)).toBe(true)
  })

  it("keeps recipes with no owner admin-only", () => {
    expect(canEditRecipe({ ownerUserId: null }, owner)).toBe(false)
  })
})
