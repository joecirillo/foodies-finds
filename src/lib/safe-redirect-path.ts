// Only same-site paths are allowed: "//evil.com" and "/\evil.com" are treated by browsers as
// other origins, which would turn the sign-in redirect into an open redirect.
export const safeRedirectPath = (value: string | null | undefined): string =>
  value?.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : "/"
