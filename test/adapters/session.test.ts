import { describe, it, expect } from "vitest"
import { aggregateTokens, calculateContextUsage } from "../../src/adapters/session"
import type { AssistantMessage } from "@opencode-ai/sdk/v2"

describe("session adapter", () => {
  describe("aggregateTokens", () => {
    it("returns zeros for empty messages", () => {
      expect(aggregateTokens([])).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })
    })

    it("sums tokens across messages", () => {
      const messages: AssistantMessage[] = [
        { tokens: { input: 100, output: 50, reasoning: 0, cache: { read: 10, write: 5 } } } as AssistantMessage,
        { tokens: { input: 200, output: 80, reasoning: 0, cache: { read: 20, write: 10 } } } as AssistantMessage,
      ]
      expect(aggregateTokens(messages)).toEqual({ input: 300, output: 130, cacheRead: 30, cacheWrite: 15 })
    })
  })

  describe("calculateContextUsage", () => {
    it("returns null for zero context size", () => {
      expect(calculateContextUsage({ input: 100, output: 50, cacheRead: 10, cacheWrite: 5 }, 0)).toBeNull()
    })

    it("calculates percentage correctly", () => {
      const usage = calculateContextUsage({ input: 100, output: 50, cacheRead: 10, cacheWrite: 5 }, 1000)
      expect(usage).toEqual({ input: 115, output: 50, usedPct: 17 })
    })
  })
})
