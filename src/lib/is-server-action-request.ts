import "server-only"
import { headers } from "next/headers"

export const isServerActionRequest = async (): Promise<boolean> =>
  (await headers()).has("next-action")
