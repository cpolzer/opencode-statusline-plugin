import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { readCache, writeCache, isStale } from "../src/util/git-cache"
import fs from "fs"
import os from "os"
import path from "path"

describe("git-cache", () => {
  const testSessionId = "test-session-123"
  const cacheDir = path.join(os.tmpdir(), "opencode-statusline-test")

  beforeEach(() => {
    fs.mkdirSync(cacheDir, { recursive: true })
  })

  afterEach(() => {
    fs.rmSync(cacheDir, { recursive: true, force: true })
  })

  it("returns null when no cache exists", () => {
    expect(readCache(testSessionId, cacheDir)).toBeNull()
  })

  it("writes and reads cache", () => {
    const data = { staged: 2, modified: 1 }
    writeCache(testSessionId, data, cacheDir)
    expect(readCache(testSessionId, cacheDir)).toEqual({ ...data, ts: expect.any(Number) })
  })

  it("detects stale cache (>5s)", () => {
    const data = { staged: 0, modified: 0 }
    writeCache(testSessionId, data, cacheDir)
    const cacheFile = path.join(cacheDir, `git-${testSessionId}.json`)
    const cached = JSON.parse(fs.readFileSync(cacheFile, "utf-8"))
    cached.ts = Date.now() - 6000
    fs.writeFileSync(cacheFile, JSON.stringify(cached))
    expect(isStale(testSessionId, cacheDir)).toBe(true)
  })

  it("detects fresh cache (<5s)", () => {
    const data = { staged: 0, modified: 0 }
    writeCache(testSessionId, data, cacheDir)
    expect(isStale(testSessionId, cacheDir)).toBe(false)
  })
})
