import { describe, it, expect } from "vitest"
import { apiError, isApiError } from "./api-error"

const responseWith = (status: number, body: Promise<unknown>) =>
  ({ status, json: () => body }) as Response

describe("apiError", () => {
  it("uses a problem detail as the message and the status as the code", async () => {
    const err = await apiError(
      responseWith(
        404,
        Promise.resolve({
          type: "about:blank",
          title: "Not Found",
          status: 404,
          detail: "Recipe not found",
          instance: "/recipes/9",
          code: "RECIPE_NOT_FOUND",
          requestId: "ref-1",
        }),
      ),
    )

    expect(err.message).toBe("Recipe not found")
    expect(err.code).toBe("404")
    expect(err.errorCode).toBe("RECIPE_NOT_FOUND")
  })

  it("does not use the problem title as the message", async () => {
    const err = await apiError(responseWith(404, Promise.resolve({ title: "Not Found" })))

    expect(err.message).toBe("API 404")
    expect(err.errorCode).toBeUndefined()
  })

  it("uses the message of this app's own API route errors", async () => {
    const err = await apiError(
      responseWith(400, Promise.resolve({ message: "A cursor is required." })),
    )

    expect(err.message).toBe("A cursor is required.")
  })

  it("falls back to the status when the body is not JSON", async () => {
    const err = await apiError(responseWith(502, Promise.reject(new Error("not json"))))

    expect(err.message).toBe("API 502")
    expect(err.code).toBe("502")
  })
})

describe("isApiError", () => {
  it("accepts errors built by apiError", async () => {
    const err = await apiError(responseWith(500, Promise.resolve({})))

    expect(isApiError(err)).toBe(true)
  })

  it("rejects plain errors and non-errors", () => {
    expect(isApiError(new Error("boom"))).toBe(false)
    expect(isApiError({ message: "boom", code: "500" })).toBe(false)
    expect(isApiError(null)).toBe(false)
  })
})
