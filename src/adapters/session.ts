import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import type { AssistantMessage } from "@opencode-ai/sdk/v2"

type TokenTotals = {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

export function aggregateTokens(messages: AssistantMessage[]): TokenTotals {
  return messages.reduce(
    (acc, msg) => ({
      input: acc.input + msg.tokens.input,
      output: acc.output + msg.tokens.output,
      cacheRead: acc.cacheRead + msg.tokens.cache.read,
      cacheWrite: acc.cacheWrite + msg.tokens.cache.write,
    }),
    { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  )
}

export function calculateContextUsage(
  tokens: TokenTotals,
  contextSize: number,
): { input: number; output: number; usedPct: number } | null {
  if (contextSize === 0) return null
  const totalInput = tokens.input + tokens.cacheRead + tokens.cacheWrite
  const usedPct = Math.round(((totalInput + tokens.output) / contextSize) * 100)
  return { input: totalInput, output: tokens.output, usedPct }
}

export function getCurrentModel(api: TuiPluginApi): { name: string; variant?: string; contextSize: number } | null {
  const route = api.route.current
  if (route.name !== "session") return null
  const sessionId = route.params.sessionID
  const messages = api.state.session.messages(sessionId)
  const assistantMessages = messages.filter((m) => m.role === "assistant") as AssistantMessage[]
  if (assistantMessages.length === 0) return null

  const last = assistantMessages.at(-1)!
  const provider = api.state.provider.find((p) => p.id === last.providerID)
  if (!provider) return null
  const model = provider.models[last.modelID]
  if (!model) return null

  return {
    name: model.name,
    variant: last.variant,
    contextSize: model.limit.context,
  }
}

export function getContextUsage(api: TuiPluginApi): { input: number; output: number; usedPct: number } | null {
  const model = getCurrentModel(api)
  if (!model) return null
  const route = api.route.current
  if (route.name !== "session") return null
  const messages = api.state.session.messages(route.params.sessionID)
  const assistantMessages = messages.filter((m) => m.role === "assistant") as AssistantMessage[]
  const tokens = aggregateTokens(assistantMessages)
  return calculateContextUsage(tokens, model.contextSize)
}

export function getSessionCost(api: TuiPluginApi): number | null {
  const route = api.route.current
  if (route.name !== "session") return null
  const session = api.state.session.get(route.params.sessionID)
  return session?.cost ?? null
}

export function getSessionDurationMs(api: TuiPluginApi): number | null {
  const route = api.route.current
  if (route.name !== "session") return null
  const session = api.state.session.get(route.params.sessionID)
  if (!session) return null
  return Date.now() - session.time.created * 1000
}
