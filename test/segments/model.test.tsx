import { describe, it, expect } from "vitest"
import { formatModelDisplay } from "../../src/segments/model"

describe("model segment", () => {
  it("formats model without variant", () => {
    expect(formatModelDisplay("claude-sonnet-4", undefined)).toBe("[claude-sonnet-4]")
  })

  it("formats model with variant", () => {
    expect(formatModelDisplay("claude-sonnet-4", "high")).toBe("[claude-sonnet-4:high]")
  })
})
