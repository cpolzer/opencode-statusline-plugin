import { describe, it, expect } from "vitest"
import { parseRemote } from "../../src/adapters/git"

describe("git adapter", () => {
  describe("parseRemote", () => {
    it("parses HTTPS remote URLs", () => {
      expect(parseRemote("https://github.com/owner/repo.git")).toEqual({ owner: "owner", repo: "repo", host: "github.com" })
    })

    it("parses SSH remote URLs", () => {
      expect(parseRemote("git@github.com:owner/repo.git")).toEqual({ owner: "owner", repo: "repo", host: "github.com" })
    })

    it("returns null for non-GitHub hosts", () => {
      expect(parseRemote("https://gitlab.com/owner/repo.git")).toBeNull()
    })

    it("returns null for invalid URLs", () => {
      expect(parseRemote("not-a-url")).toBeNull()
    })
  })
})
