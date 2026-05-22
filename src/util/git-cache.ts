import fs from "fs"
import path from "path"

const STALE_MS = 5000

type GitCacheData = {
  staged: number
  modified: number
  ts: number
}

export function cachePath(sessionId: string, cacheDir: string): string {
  return path.join(cacheDir, `git-${sessionId}.json`)
}

export function readCache(sessionId: string, cacheDir: string): GitCacheData | null {
  const file = cachePath(sessionId, cacheDir)
  if (!fs.existsSync(file)) return null
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"))
  } catch {
    return null
  }
}

export function writeCache(sessionId: string, data: { staged: number; modified: number }, cacheDir: string): void {
  const file = cachePath(sessionId, cacheDir)
  fs.writeFileSync(file, JSON.stringify({ ...data, ts: Date.now() }))
}

export function isStale(sessionId: string, cacheDir: string): boolean {
  const cached = readCache(sessionId, cacheDir)
  if (!cached) return true
  return Date.now() - cached.ts > STALE_MS
}
