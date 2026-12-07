import { isApiError } from "@/lib/api-error"

export const SIGN_IN_AGAIN_MESSAGE =
  "Your sign-in has expired. Sign in again in a new tab to keep your changes here, then try again."
export const NOT_RECIPE_OWNER_MESSAGE =
  "You can't edit this recipe. Only the person who added it can change it."
export const SERVER_ERROR_MESSAGE = "Something went wrong on our end. Please try again."

const USER_SIGN_IN_ERROR_CODES = new Set(["SIGN_IN_REQUIRED", "INVALID_USER_TOKEN"])

export const needsSignInAgain = (err: unknown) =>
  isApiError(err) && err.code === "401" && USER_SIGN_IN_ERROR_CODES.has(err.errorCode ?? "")

export const writeErrorMessage = (err: unknown, fallback: string): string => {
  if (!(err instanceof Error)) return fallback
  if (!isApiError(err)) return err.message
  if (needsSignInAgain(err)) return SIGN_IN_AGAIN_MESSAGE
  if (err.code === "401") return SERVER_ERROR_MESSAGE
  if (err.code === "403" && err.errorCode === "NOT_RECIPE_OWNER") return NOT_RECIPE_OWNER_MESSAGE
  if (err.code === "500") return SERVER_ERROR_MESSAGE
  return err.message
}
