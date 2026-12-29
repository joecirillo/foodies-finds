import { describe, it, expect } from "vitest"
import type { ApiError } from "@/lib/api-error"
import {
  NOT_RECIPE_OWNER_MESSAGE,
  SERVER_ERROR_MESSAGE,
  SIGN_IN_AGAIN_MESSAGE,
  writeErrorMessage,
} from "./write-error-message"

const apiError = (code: string, message: string, errorCode?: string) =>
  Object.assign(new Error(message), { code, errorCode }) as ApiError

describe("writeErrorMessage", () => {
  it.each(["SIGN_IN_REQUIRED", "INVALID_USER_TOKEN"])(
    "asks the user to sign in again on 401 %s",
    (code) => {
      expect(writeErrorMessage(apiError("401", "Sign in required", code), "fallback")).toBe(
        SIGN_IN_AGAIN_MESSAGE,
      )
    },
  )

  it("treats a rejected API key as our failure, not the user's", () => {
    expect(
      writeErrorMessage(apiError("401", "Invalid API key", "INVALID_API_KEY"), "fallback"),
    ).toBe(SERVER_ERROR_MESSAGE)
  })

  it("explains that only the owner can edit on 403 NOT_RECIPE_OWNER", () => {
    expect(writeErrorMessage(apiError("403", "Forbidden", "NOT_RECIPE_OWNER"), "fallback")).toBe(
      NOT_RECIPE_OWNER_MESSAGE,
    )
  })

  it("hides server error details", () => {
    expect(writeErrorMessage(apiError("500", "db exploded"), "fallback")).toBe(SERVER_ERROR_MESSAGE)
  })

  it("passes through a client error message", () => {
    expect(writeErrorMessage(apiError("400", "Name is required"), "fallback")).toBe(
      "Name is required",
    )
  })

  it("uses the fallback for a non-Error value", () => {
    expect(writeErrorMessage("boom", "fallback")).toBe("fallback")
  })

  it.each(["502", "503"])("hides upstream details on %s", (status) => {
    expect(writeErrorMessage(apiError(status, "Bad gateway: hyperdrive"), "fallback")).toBe(
      SERVER_ERROR_MESSAGE,
    )
  })

  it("hides internal messages from errors that didn't come from the API", () => {
    expect(writeErrorMessage(new TypeError("fetch failed"), "fallback")).toBe("fallback")
  })
})
