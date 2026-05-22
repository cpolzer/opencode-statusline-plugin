import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { readCache, writeCache, isStale } from "../util/git-cache"
import os from "os"
import path from "path"

export type RemoteInfo = {
  owner: string
  repo: string
  host: string
}

export function parseRemote(url: string): RemoteInfo | null {
  let normalized = url
  if (url.startsWith("git@")) {
    normalized = "https://" + url.slice("git@".length).replace(":", "/")
  }
  normalized = normalized.replace(/\.git$/, "")

  try {
    const parsed = new URL(normalized)
    if (parsed.hostname !== "github.com") return null
    const parts = parsed.pathname.split("/").filter(Boolean)
    if (parts.length < 2) return null
    return { owner: parts[0], repo: parts[1], host: parsed.hostname }
  } catch {
    return null
  }
}

export function getRemote(api: TuiPluginApi): RemoteInfo | null {
  const vcs = api.state.vcs
  if (!vcs) return null
  // Remote URL would need to be obtained via git command or state
  // For now, return null — implementation requires Bun.spawn to get git remote
  return null
}

export async function getDiffStats(api: TuiPluginApi): Promise<{ staged: number; modified: number } | null> {
  const vcs = api.state.vcs
  if (!vcs) return null

  const sessionId = api.route.current.name === "session" ? api.route.current.params.sessionID : "home"
  const cacheDir = path.join(os.tmpdir(), "opencode-statusline")

  if (!isStale(sessionId, cacheDir)) {
    const cached = readCache(sessionId, cacheDir)
    if (cached) return { staged: cached.staged, modified: cached.modified }
  }

  try {
    const stagedProc = Bun.spawn(["git", "diff", "--cached", "--numstat"])
    const stagedOut = await new Response(stagedProc.stdout).text()
    const staged = stagedOut.trim() ? stagedOut.trim().split("\n").length : 0

    const modifiedProc = Bun.spawn(["git", "diff", "--numstat"])
    const modifiedOut = await new Response(modifiedProc.stdout).text()
    const modified = modifiedOut.trim() ? modifiedOut.trim().split("\n").length : 0

    writeCache(sessionId, { staged, modified }, cacheDir)
    return { staged, modified }
  } catch {
    return null
  }
}
