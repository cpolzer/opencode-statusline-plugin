import type { TuiPluginApi } from "@opencode-ai/plugin/tui"

export type RateLimitInfo = {
  fiveHour: number
  sevenDay: number
  monthly: number
}

/**
 * Deferred until opencode exposes a public API for Go rate limits.
 * Currently computed server-side in the console app.
 */
export async function fetchRateLimits(_api: TuiPluginApi): Promise<RateLimitInfo | null> {
  return null
}
