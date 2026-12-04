export type ApiError = Error & { code: string; errorCode?: string }

type ErrorBody = { detail?: unknown; message?: unknown; code?: unknown }

export const isApiError = (value: unknown): value is ApiError =>
  value instanceof Error && typeof (value as Partial<ApiError>).code === "string"

const messageFrom = (body: ErrorBody | null) => {
  if (typeof body?.detail === "string") return body.detail
  if (typeof body?.message === "string") return body.message
  return null
}

export const apiError = async (res: Response): Promise<ApiError> => {
  const body: ErrorBody | null = await res.json().catch(() => null)
  const err = new Error(messageFrom(body) ?? `API ${res.status}`) as ApiError
  err.code = String(res.status)
  if (typeof body?.code === "string") err.errorCode = body.code
  return err
}
