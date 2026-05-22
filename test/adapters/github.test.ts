import { describe, it, expect } from "vitest"
import { buildPrUrl } from "../../src/adapters/github"

describe("github adapter", () => {
  it("builds correct PR URL", () => {
    expect(buildPrUrl("owner", "repo", "main")).toBe(
      "https://api.github.com/repos/owner/repo/pulls?head=owner:main&state=open"
    )
  })
})
