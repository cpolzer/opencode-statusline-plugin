import { describe, it, expect } from "vitest"
import { fetchRateLimits } from "../../src/adapters/opencode-api"

describe("opencode-api adapter", () => {
  it("returns null (deferred)", async () => {
    expect(await fetchRateLimits({} as any)).toBeNull()
  })
})
