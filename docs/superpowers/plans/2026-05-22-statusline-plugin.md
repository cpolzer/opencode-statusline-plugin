# Status Line Plugin Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a configurable TUI status line plugin for OpenCode with 7 metric segments, 4 data adapters, 3 utilities, and full documentation.

**Architecture:** Layered design — adapters fetch/parse data (pure functions), utilities handle shared rendering logic, segments compose adapters+utilities into SolidJS components, statusline.tsx composes segments into a layout row, index.ts registers the plugin.

**Tech Stack:** TypeScript, SolidJS (opentui), Bun runtime, Vitest for testing, `@opencode-ai/plugin/tui` plugin API

---

## Chunk 1: Utilities (progress-bar, time-format, git-cache)

### Task 1: Progress Bar Utility

**Files:**
- Create: `src/util/progress-bar.ts`
- Create: `test/progress-bar.test.ts`

- [ ] **Step 1: Write failing tests for progress bar rendering**

```ts
import { describe, it, expect } from "vitest"
import { render, color } from "../src/util/progress-bar"

describe("progress-bar", () => {
  describe("render", () => {
    it("renders empty bar at 0%", () => {
      expect(render(0)).toBe("░░░░░░░░░░")
    })
    it("renders full bar at 100%", () => {
      expect(render(100)).toBe("▓▓▓▓▓▓▓▓▓▓")
    })
    it("renders partial bar at 30%", () => {
      expect(render(30)).toBe("▓▓▓░░░░░░░")
    })
    it("caps at 100%", () => {
      expect(render(150)).toBe("▓▓▓▓▓▓▓▓▓▓")
    })
    it("handles negative as 0%", () => {
      expect(render(-10)).toBe("░░░░░░░░░░")
    })
  })

  describe("color", () => {
    it("returns green for < 70%", () => {
      expect(color(69)).toBe("green")
    })
    it("returns yellow for 70-89%", () => {
      expect(color(70)).toBe("yellow")
      expect(color(89)).toBe("yellow")
    })
    it("returns red for >= 90%", () => {
      expect(color(90)).toBe("red")
      expect(color(100)).toBe("red")
    })
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/progress-bar.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement progress-bar utility**

```ts
const BAR_WIDTH = 10
const FILLED_CHAR = "▓"
const EMPTY_CHAR = "░"

export function render(pct: number): string {
  const clamped = Math.max(0, Math.min(100, pct))
  const filled = Math.round((clamped * BAR_WIDTH) / 100)
  const empty = BAR_WIDTH - filled
  return FILLED_CHAR.repeat(filled) + EMPTY_CHAR.repeat(empty)
}

export type BarColor = "green" | "yellow" | "red"

export function color(pct: number): BarColor {
  if (pct >= 90) return "red"
  if (pct >= 70) return "yellow"
  return "green"
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/progress-bar.test.ts`
Expected: PASS (all 8 tests)

- [ ] **Step 5: Commit**

```bash
git add src/util/progress-bar.ts test/progress-bar.test.ts
git commit -m "feat: add progress-bar utility with tests"
```

### Task 2: Time Format Utility

**Files:**
- Create: `src/util/time-format.ts`
- Create: `test/time-format.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest"
import { format } from "../src/util/time-format"

describe("time-format", () => {
  it("formats seconds", () => {
    expect(format(12000)).toBe("0m 12s")
  })
  it("formats minutes and seconds", () => {
    expect(format(192000)).toBe("3m 12s")
  })
  it("switches to hours at 60 minutes", () => {
    expect(format(3600000)).toBe("1h 0m")
  })
  it("formats hours and minutes", () => {
    expect(format(5100000)).toBe("1h 25m")
  })
  it("handles zero", () => {
    expect(format(0)).toBe("0m 0s")
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/time-format.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement time-format utility**

```ts
export function format(ms: number): string {
  const totalSec = Math.floor(ms / 1000)
  const mins = Math.floor(totalSec / 60)
  const secs = totalSec % 60

  if (mins >= 60) {
    const hours = Math.floor(mins / 60)
    const remainingMins = mins % 60
    return `${hours}h ${remainingMins}m`
  }
  return `${mins}m ${secs}s`
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/time-format.test.ts`
Expected: PASS (all 5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/util/time-format.ts test/time-format.test.ts
git commit -m "feat: add time-format utility with tests"
```

### Task 3: Git Cache Utility

**Files:**
- Create: `src/util/git-cache.ts`
- Create: `test/git-cache.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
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
    // Manually set timestamp to 6 seconds ago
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/git-cache.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement git-cache utility**

```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/git-cache.test.ts`
Expected: PASS (all 4 tests)

- [ ] **Step 5: Commit**

```bash
git add src/util/git-cache.ts test/git-cache.test.ts
git commit -m "feat: add git-cache utility with tests"
```

---

## Chunk 2: Adapters (session, git, github, opencode-api)

### Task 4: Session Adapter

**Files:**
- Create: `src/adapters/session.ts`
- Create: `test/adapters/session.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/adapters/session.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement session adapter**

```ts
import type { TuiPluginApi, AssistantMessage } from "@opencode-ai/sdk/v2"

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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/adapters/session.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/adapters/session.ts test/adapters/session.test.ts
git commit -m "feat: add session adapter with tests"
```

### Task 5: Git Adapter

**Files:**
- Create: `src/adapters/git.ts`
- Create: `test/adapters/git.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/adapters/git.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement git adapter**

```ts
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
    normalized = url.replace("git@", "https://").replace(":", "/")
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
  // Get remote URL via git command — would use Bun.spawn in actual implementation
  // For the plan, this is the intended logic:
  //   const proc = Bun.spawn(["git", "remote", "get-url", "origin"])
  //   const url = await new Response(proc.stdout).text()
  //   return parseRemote(url.trim())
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
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/adapters/git.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/adapters/git.ts test/adapters/git.test.ts
git commit -m "feat: add git adapter with remote parsing tests"
```

### Task 6: GitHub Adapter

**Files:**
- Create: `src/adapters/github.ts`
- Create: `test/adapters/github.test.ts`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest"
import { buildPrUrl } from "../../src/adapters/github"

describe("github adapter", () => {
  it("builds correct PR URL", () => {
    expect(buildPrUrl("owner", "repo", "main")).toBe(
      "https://api.github.com/repos/owner/repo/pulls?head=owner:main&state=open"
    )
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test test/adapters/github.test.ts`
Expected: FAIL

- [ ] **Step 3: Implement github adapter**

```ts
export type PrInfo = {
  number: number
  url: string
  title: string
}

export function buildPrUrl(owner: string, repo: string, branch: string): string {
  return `https://api.github.com/repos/${owner}/${repo}/pulls?head=${owner}:${branch}&state=open`
}

export async function fetchOpenPr(owner: string, repo: string, branch: string): Promise<PrInfo | null> {
  const url = buildPrUrl(owner, repo, branch)
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "opencode-statusline-plugin",
      },
    })
    if (!response.ok) return null
    const prs = await response.json()
    if (!Array.isArray(prs) || prs.length === 0) return null
    const pr = prs[0]
    return {
      number: pr.number,
      url: pr.html_url,
      title: pr.title,
    }
  } catch {
    return null
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test test/adapters/github.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/adapters/github.ts test/adapters/github.test.ts
git commit -m "feat: add github adapter with tests"
```

### Task 7: OpenCode API Adapter (stub)

**Files:**
- Create: `src/adapters/opencode-api.ts`
- Create: `test/adapters/opencode-api.test.ts`

- [ ] **Step 1: Write test for stub**

```ts
import { describe, it, expect } from "vitest"
import { fetchRateLimits } from "../../src/adapters/opencode-api"

describe("opencode-api adapter", () => {
  it("returns null (deferred)", async () => {
    expect(await fetchRateLimits({} as any)).toBeNull()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test test/adapters/opencode-api.test.ts`
Expected: FAIL — module not found

- [ ] **Step 3: Implement stub adapter**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test test/adapters/opencode-api.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/adapters/opencode-api.ts test/adapters/opencode-api.test.ts
git commit -m "feat: add opencode-api adapter stub with test"
```

---

## Chunk 3: Segments

### Task 8: Model Segment

**Files:**
- Create: `src/segments/model.tsx`
- Create: `test/segments/model.test.tsx`

- [ ] **Step 1: Write failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test test/segments/model.test.tsx`
Expected: FAIL

- [ ] **Step 3: Implement model segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, Show } from "solid-js"
import { getCurrentModel } from "../adapters/session"

export function formatModelDisplay(name: string, variant?: string): string {
  return variant ? `[${name}:${variant}]` : `[${name}]`
}

export function ModelSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const model = createMemo(() => getCurrentModel(props.api))

  return (
    <Show when={model()}>
      <text fg={theme().text}>{formatModelDisplay(model()!.name, model()!.variant)}</text>
    </Show>
  )
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test test/segments/model.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/segments/model.tsx test/segments/model.test.tsx
git commit -m "feat: add ModelSegment with variant display"
```

### Task 9: Context Segment

**Files:**
- Create: `src/segments/context.tsx`

- [ ] **Step 1: Implement context segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, Show } from "solid-js"
import { getContextUsage } from "../adapters/session"
import { render as renderBar, color as barColor } from "../util/progress-bar"

export function ContextSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const usage = createMemo(() => getContextUsage(props.api))

  const barColorMap = {
    green: theme().success,
    yellow: theme().warning,
    red: theme().error,
  }

  return (
    <Show when={usage()}>
      <text fg={barColorMap[barColor(usage()!.usedPct)]}>
        {renderBar(usage()!.usedPct)} {usage()!.usedPct}%
      </text>
    </Show>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/context.tsx
git commit -m "feat: add ContextSegment with progress bar"
```

### Task 10: Cost Segment

**Files:**
- Create: `src/segments/cost.tsx`

- [ ] **Step 1: Implement cost segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, Show } from "solid-js"
import { getSessionCost } from "../adapters/session"

export function CostSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const cost = createMemo(() => getSessionCost(props.api))

  return (
    <Show when={cost() != null && cost()! > 0}>
      <text fg={theme().text}>${cost()!.toFixed(2)}</text>
    </Show>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/cost.tsx
git commit -m "feat: add CostSegment"
```

### Task 11: Duration Segment

**Files:**
- Create: `src/segments/duration.tsx`

- [ ] **Step 1: Implement duration segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createSignal, createEffect, onCleanup, Show } from "solid-js"
import { getSessionDurationMs } from "../adapters/session"
import { format } from "../util/time-format"

export function DurationSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const [elapsed, setElapsed] = createSignal<number | null>(null)

  const tick = () => {
    const ms = getSessionDurationMs(props.api)
    setElapsed(ms)
  }

  tick()
  const interval = setInterval(tick, 1000)
  onCleanup(() => clearInterval(interval))

  return (
    <Show when={elapsed() != null}>
      <text fg={theme().textMuted}>{format(elapsed()!)}</text>
    </Show>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/duration.tsx
git commit -m "feat: add DurationSegment with live updates"
```

### Task 12: Git Segment

**Files:**
- Create: `src/segments/git.tsx`

- [ ] **Step 1: Implement git segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, createSignal, onCleanup, Show } from "solid-js"
import { getDiffStats } from "../adapters/git"

export function GitSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const branch = createMemo(() => props.api.state.vcs?.branch)
  const [stats, setStats] = createSignal<{ staged: number; modified: number } | null>(null)

  const refreshStats = async () => {
    if (!branch()) return
    const result = await getDiffStats(props.api)
    if (result) setStats(result)
  }

  refreshStats()
  const interval = setInterval(refreshStats, 5000)
  onCleanup(() => clearInterval(interval))

  return (
    <Show when={branch()}>
      <text fg={theme().textMuted}>
        🌿 {branch()}
        <Show when={stats()}>
          {" "}
          +{stats()!.staged} ~{stats()!.modified}
        </Show>
      </text>
    </Show>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/git.tsx
git commit -m "feat: add GitSegment with cached diff stats"
```

### Task 13: PR Segment

**Files:**
- Create: `src/segments/pr.tsx`

- [ ] **Step 1: Implement pr segment**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createResource, Show } from "solid-js"
import { getRemote } from "../adapters/git"
import { fetchOpenPr } from "../adapters/github"

async function fetchPr(api: TuiPluginApi) {
  const remote = getRemote(api)
  if (!remote) return null
  const branch = api.state.vcs?.branch
  if (!branch) return null
  return fetchOpenPr(remote.owner, remote.repo, branch)
}

export function PrSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const [pr] = createResource(() => fetchPr(props.api))

  return (
    <Show when={pr()}>
      <text fg={theme().accent}>#{pr()!.number}</text>
    </Show>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/pr.tsx
git commit -m "feat: add PrSegment (GitHub only, stub)"
```

### Task 14: Rate Limit Segment (stub)

**Files:**
- Create: `src/segments/ratelimit.tsx`

- [ ] **Step 1: Implement ratelimit segment stub**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"

/**
 * Deferred until opencode exposes a public API for Go rate limits.
 */
export function RateLimitSegment(_props: { api: TuiPluginApi }) {
  return null
}
```

- [ ] **Step 2: Commit**

```bash
git add src/segments/ratelimit.tsx
git commit -m "feat: add RateLimitSegment stub (deferred)"
```

---

## Chunk 4: Composition and Plugin Entry

### Task 15: StatusLine Composition

**Files:**
- Create: `src/statusline.tsx`

- [ ] **Step 1: Implement StatusLine component**

```tsx
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { ModelSegment } from "./segments/model"
import { ContextSegment } from "./segments/context"
import { CostSegment } from "./segments/cost"
import { DurationSegment } from "./segments/duration"
import { GitSegment } from "./segments/git"
import { PrSegment } from "./segments/pr"
import { RateLimitSegment } from "./segments/ratelimit"

export function StatusLine(props: { api: TuiPluginApi }) {
  return (
    <box width="100%" flexDirection="row" gap={2} paddingLeft={2} paddingRight={2}>
      <ModelSegment api={props.api} />
      <ContextSegment api={props.api} />
      <CostSegment api={props.api} />
      <DurationSegment api={props.api} />
      <box flexGrow={1} />
      <GitSegment api={props.api} />
      <PrSegment api={props.api} />
      <RateLimitSegment api={props.api} />
    </box>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/statusline.tsx
git commit -m "feat: add StatusLine composition component"
```

### Task 16: Plugin Entry

**Files:**
- Create: `src/index.ts`

- [ ] **Step 1: Implement plugin entry**

```tsx
import { StatusLine } from "./statusline"
import type { TuiPlugin } from "@opencode-ai/plugin/tui"

export const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 1,
    slots: {
      app_bottom() {
        return <StatusLine api={api} />
      },
    },
  })
}
```

- [ ] **Step 2: Update package.json exports**

```json
{
  "name": "@hai-fai-solutions/opencode-statusline-plugin",
  "version": "0.0.1",
  "description": "Configurable status line plugin for OpenCode",
  "type": "module",
  "main": "src/index.ts",
  "exports": {
    ".": "./src/index.ts"
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/index.ts package.json
git commit -m "feat: add plugin entry point and update package.json"
```

---

## Chunk 5: Documentation

### Task 17: README.md

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create README**

```markdown
# OpenCode Status Line Plugin

A configurable status line plugin for [OpenCode](https://opencode.ai) that displays real-time session metrics at the bottom of the TUI.

## Features

- **Model** — Current model name and reasoning effort variant (e.g., `[claude-sonnet-4:high]`)
- **Context** — Context window usage with color-coded progress bar
- **Cost** — Cumulative session cost in USD
- **Duration** — Live wall-clock session timer
- **Git** — Current branch with staged/modified file counts
- **PR** — Open GitHub PR number for the current branch
- **Rate Limits** — Go subscription usage (deferred pending public API)

## Installation

### Development

```bash
git clone https://github.com/cpolzer/opencode-statusline-plugin
```

Add to your `opencode.json`:

```json
{
  "plugin": ["./opencode-statusline-plugin/src/index.ts"]
}
```

### Production (npm)

```bash
opencode plugin add @hai-fai-solutions/opencode-statusline-plugin
```

### Global vs Project-Scoped

| Location | Scope |
|----------|-------|
| `~/.config/opencode/opencode.json` | All projects |
| `<project>/opencode.json` | Single project |
| `~/.config/opencode/plugins/*.ts` | Auto-discovered |

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed design.

## Contributing

See [CONTRIBUTORS.md](./CONTRIBUTORS.md).

## License

MIT
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add README"
```

### Task 18: ARCHITECTURE.md

**Files:**
- Create: `ARCHITECTURE.md`

- [ ] **Step 1: Create ARCHITECTURE**

```markdown
# Architecture

## Overview

This plugin follows a layered architecture:

```
src/
├── index.ts              → Plugin entry (slot registration)
├── statusline.tsx        → Layout composition
├── segments/             → UI components (rendering only)
├── adapters/             → Data fetching & parsing (pure functions)
└── util/                 → Shared helpers
```

## Layers

### Adapters (`src/adapters/`)

Pure functions that fetch and parse data. No JSX, no UI concerns. Independently testable.

| Adapter | Responsibility |
|---------|---------------|
| `session.ts` | Token aggregation, model lookup, cost, duration |
| `git.ts` | Remote URL parsing, git diff commands |
| `github.ts` | GitHub REST API client |
| `opencode-api.ts` | Console API client (deferred) |

### Segments (`src/segments/`)

SolidJS components that call adapters for data, handle rendering. Each returns `null` when data is unavailable.

### Utilities (`src/util/`)

Shared rendering logic: progress bars, git caching, time formatting.

## Data Flow

```
TuiPluginApi → Adapters (pure data) → Segments (JSX) → StatusLine (layout) → app_bottom slot
```

## Adding a New Segment

1. Create adapter in `src/adapters/` (if needed)
2. Create segment in `src/segments/`
3. Import and add to `src/statusline.tsx`
4. Add tests
```

- [ ] **Step 2: Commit**

```bash
git add ARCHITECTURE.md
git commit -m "docs: add ARCHITECTURE.md"
```

### Task 19: CONTRIBUTORS.md

**Files:**
- Create: `CONTRIBUTORS.md`

- [ ] **Step 1: Create CONTRIBUTORS**

```markdown
# Contributing

## Getting Started

```bash
git clone https://github.com/cpolzer/opencode-statusline-plugin
cd opencode-statusline-plugin
bun install
bun test
```

## Coding Conventions

This project follows the [OpenCode AGENTS.md](https://github.com/anomalyco/opencode/blob/dev/AGENTS.md) style guide:

- Single function unless composable/reusable
- No unnecessary destructuring
- No `else` statements (early returns)
- Prefer `.catch()` over `try/catch`
- No `any` types, prefer `const` over `let`
- Use Bun helpers like `Bun.file()` when applicable

## Testing

- Adapters and utilities: Vitest unit tests
- Segments: Component tests with mocked `TuiPluginApi`
- Run: `bun test`

## PR Requirements

- Reference an existing issue
- Follow conventional commit titles: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`
- Include tests for new functionality
- Keep PRs small and focused
```

- [ ] **Step 2: Commit**

```bash
git add CONTRIBUTORS.md
git commit -m "docs: add CONTRIBUTORS.md"
```

### Task 20: AGENTS.md

**Files:**
- Create: `AGENTS.md`

- [ ] **Step 1: Create AGENTS**

```markdown
# AGENTS.md

## Code Style

- Follow OpenCode style: no `else`, no unnecessary destructuring, no `any`
- Prefer `const` over `let`, ternaries over reassignment
- Inline single-use values

## Effect Conventions

Not applicable — this plugin uses SolidJS signals, not Effect.

## SolidJS Patterns

- Use `createMemo` for derived state
- Use `createResource` for async data
- Use `createSignal` for mutable state
- Components receive `{ api: TuiPluginApi }` as props
- Return `null` when data is unavailable

## Testing

- Test framework: Vitest
- Run: `bun test`
- Mock `TuiPluginApi` for segment tests
- Test adapters with pure function inputs

## File Naming

- `src/segments/*.tsx` — one segment per file
- `src/adapters/*.ts` — one adapter per file
- `src/util/*.ts` — one utility per file
- Tests mirror source structure: `test/**/*.test.ts`
```

- [ ] **Step 2: Commit**

```bash
git add AGENTS.md
git commit -m "docs: add AGENTS.md"
```

---

## Chunk 6: Cleanup and Verification

### Task 21: Remove old skeleton files

**Files:**
- Delete: `statusline.ts` (old skeleton at repo root)

- [ ] **Step 1: Remove old skeleton**

```bash
rm -f statusline.ts
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "chore: remove old skeleton file"
```

### Task 22: Final verification

- [ ] **Step 1: Run all tests**

```bash
bun test
```

Expected: All tests pass

- [ ] **Step 2: Verify file structure**

```bash
find src -type f | sort
```

Expected:
```
src/index.ts
src/statusline.tsx
src/adapters/git.ts
src/adapters/github.ts
src/adapters/opencode-api.ts
src/adapters/session.ts
src/segments/context.tsx
src/segments/cost.tsx
src/segments/duration.tsx
src/segments/git.tsx
src/segments/model.tsx
src/segments/pr.tsx
src/segments/ratelimit.tsx
src/util/git-cache.ts
src/util/progress-bar.ts
src/util/time-format.ts
```

- [ ] **Step 3: Commit final state**

```bash
git add -A && git commit -m "chore: final verification and cleanup"
```

---

> **Plan complete.** Total: 22 tasks across 6 chunks. Each chunk produces working, testable software.