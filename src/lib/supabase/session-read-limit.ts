export const SESSION_READ_TIMEOUT_MS = 3_000

export const createSessionReadLimit = () => {
  const signal = AbortSignal.timeout(SESSION_READ_TIMEOUT_MS)
  const timedOut = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
  timedOut.catch(() => undefined)

  const limitedFetch: typeof fetch = (input, init) => fetch(input, { ...init, signal })
  const withinLimit = <T>(read: Promise<T>): Promise<T> => Promise.race([read, timedOut])

  return { limitedFetch, withinLimit }
}
