const SAME_SITE_BASE = "http://same-site.invalid"

export const safeRedirectPath = (value: string | null | undefined): string => {
  if (!value?.startsWith("/") || !URL.canParse(value, SAME_SITE_BASE)) return "/"
  const resolved = new URL(value, SAME_SITE_BASE)
  const path = `${resolved.pathname}${resolved.search}${resolved.hash}`
  return resolved.origin === SAME_SITE_BASE && !path.startsWith("//") ? path : "/"
}
