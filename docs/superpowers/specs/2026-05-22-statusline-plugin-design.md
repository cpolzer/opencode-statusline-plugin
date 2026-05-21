# Status Line Plugin Design

**Date:** 2026-05-22
**Author:** Hai-Fai Solutions
**Repository:** https://github.com/cpolzer/opencode-statusline-plugin

## Overview

A TUI plugin for OpenCode that renders a configurable status line in the `app_bottom` slot, displaying real-time session metrics: model, context usage, cost, duration, git status, open PR, and rate limits.

## Architecture

### File Structure

```
src/
├── index.ts              # Plugin entry point, exports tui
├── statusline.tsx        # Composition: StatusLine component (layout only)
├── segments/
│   ├── model.tsx         # Model name display
│   ├── context.tsx       # Context window usage + progress bar
│   ├── cost.tsx          # Session cost in USD
│   ├── duration.tsx      # Wall-clock session duration
│   ├── git.tsx           # Git branch + staged/modified counts
│   ├── pr.tsx            # Open GitHub PR number
│   └── ratelimit.tsx     # Go subscription rate limits (deferred)
├── adapters/
│   ├── git.ts            # Remote parsing, branch, diff commands
│   ├── github.ts         # GitHub REST API client (PRs)
│   ├── opencode-api.ts   # Console API client (rate limits, Go usage)
│   └── session.ts        # Token aggregation, model lookup, cost/duration
└── util/
    ├── progress-bar.ts   # Bar rendering + color thresholds
    ├── git-cache.ts      # Session-based git diff caching
    └── time-format.ts    # Duration formatting logic
```

### Plugin Entry (`src/index.ts`)

Single TUI plugin registration. Delegates rendering to `StatusLine`.

```ts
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

### Composition (`src/statusline.tsx`)

Pure layout component. Renders a full-width row with `gap={2}`. Segments are independent — each returns `null` when data is unavailable, and the row gracefully shrinks.

```tsx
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

### Segment Contract

Each segment in `src/segments/` follows the same pattern:
- Export a named SolidJS component function
- Receives `{ api: TuiPluginApi }` as props
- Returns `JSX.Element | null`
- Handles its own data fetching, caching, and error boundaries
- No shared mutable state between segments

### Utilities (`src/util/`)

| Module | Responsibility |
|--------|---------------|
| `progress-bar.ts` | Renders `▓▓░░░░░░░░` bar, applies color thresholds (green/yellow/red) |
| `git-cache.ts` | Session-keyed cache file in `/tmp/`, stale detection (>5s), read/write |
| `time-format.ts` | Converts milliseconds to `3m 12s` or `1h 23m` format |

### Adapters (`src/adapters/`)

Adapters encapsulate data fetching and parsing logic. Segments call adapters for data, then handle rendering. Adapters are independently testable and return plain data objects — no JSX, no UI concerns.

| Adapter | Consumers | Responsibility |
|---------|-----------|----------------|
| `session.ts` | ModelSegment, ContextSegment, CostSegment, DurationSegment | Token aggregation, model lookup, cost summing, duration calculation |
| `git.ts` | GitSegment, PrSegment | Remote URL parsing (SSH→HTTPS), branch info, diff commands |
| `github.ts` | PrSegment | GitHub REST API client for fetching open PRs |
| `opencode-api.ts` | RateLimitSegment | Console API client for Go subscription rate limits |

**`session.ts` exports:**

```ts
export function getCurrentModel(api: TuiPluginApi): { name: string; variant?: string; contextSize: number } | null
export function getContextUsage(api: TuiPluginApi): { input: number; output: number; usedPct: number } | null
export function getSessionCost(api: TuiPluginApi): number | null
export function getSessionDurationMs(api: TuiPluginApi): number | null
```

**`git.ts` exports:**

```ts
export function getRemote(): { owner: string; repo: string } | null
export function getDiffStats(): { staged: number; modified: number } | null
```

**`github.ts` exports:**

```ts
export async function fetchOpenPr(owner: string, repo: string, branch: string): { number: number; url: string } | null
```

**`opencode-api.ts` exports:**

```ts
export async function fetchRateLimits(api: TuiPluginApi): { fiveHour: number; sevenDay: number; monthly: number } | null
```

## Data Sources

### Available from TuiPluginApi (no external calls)

| Segment | Source | Fields |
|---------|--------|--------|
| Model | `api.state.provider` + session messages | Model name from provider catalog |
| Context | `Session.tokens` + `Model.limit.context` | Cumulative input/output/cache vs context size |
| Cost | `Session.cost` | Cumulative session cost in USD |
| Duration | `Session.time.created` | Wall-clock from session start |
| Git (branch) | `api.state.vcs?.branch` | Current git branch |

### Requires external calls

| Segment | Source | Method |
|---------|--------|--------|
| Git (staged/modified) | `git diff` commands | `Bun.spawn()` with session-based caching |
| PR | GitHub REST API | Parse git remote → `GET /repos/{owner}/{repo}/pulls` |
| Rate Limits | opencode Go API | HTTP GET to auth endpoint with session token |

### Context Calculation

OpenCode does not expose `context_window.used_percentage` directly. Must be calculated from cumulative session tokens:

```
total_input = Σ(input + cache.read + cache.write) across all assistant messages
total_output = Σ(output) across all assistant messages
context_size = model.limit.context
used_pct = ((total_input + total_output) / context_size) * 100
```

Output tokens are included because they consume context window space alongside input tokens.

## Segment Specifications

### ModelSegment

- Calls `session.getCurrentModel(api)` for model name, variant, and context size
- Renders: `[model-name]` or `[model-name:variant]` when variant is set (e.g., `[claude-sonnet-4:high]`)
- Returns `null` if no session or no model selected

### ContextSegment

- Calls `session.getContextUsage(api)` for input/output/usedPct
- Renders a 10-character progress bar via `progressBar.render(usedPct)`: `▓▓░░░░░░░░ 12%`
- Color thresholds applied by `progressBar.color(usedPct)`:
  - Green (< 70%)
  - Yellow (70-89%)
  - Red (≥ 90%)
- Returns `null` before first API response

### CostSegment

- Calls `session.getSessionCost(api)` for cumulative USD
- Renders: `$0.42`
- Returns `null` if cost is 0 or unavailable

### DurationSegment

- Calls `session.getSessionDurationMs(api)` for elapsed milliseconds
- Uses `setInterval` (1s) for live updates
- Formats via `timeFormat.format(ms)`:
  - Under 60 minutes: `3m 12s`
  - 60+ minutes: `1h 23m`
- Returns `null` if no active session

### GitSegment

- Branch: from `api.state.vcs?.branch`
- Staged/modified: calls `git.getDiffStats()` which uses `git-cache.ts` for caching
- Cache: results stored in `/tmp/opencode-statusline-git-{session_id}.json` as `{ staged: N, modified: N, ts: epoch_ms }`. Stale detection: if file is missing or `Date.now() - ts > 5000`, re-run git commands and overwrite.
- Renders: `🌿 main +2 ~1` (emoji may not render in all terminals; no fallback needed — terminal renders as replacement character or blank)
- Returns `null` outside a git repo (detected by `api.state.vcs` being undefined)

### PrSegment

- **Scope: GitHub only.** GitLab, Bitbucket, and other providers are out of scope for this version.
- Calls `git.getRemote()` for owner/repo, returns `null` if not GitHub
- Calls `github.fetchOpenPr(owner, repo, branch)` for PR info
- Renders: `#1234` (clickable via OSC 8 if terminal supports hyperlinks)
- Returns `null` if no git remote, no open PR, remote is not GitHub, or API request fails

### RateLimitSegment

- **Deferred until API is available.** The opencode Go rate limit data (5h rolling, weekly, monthly) is computed server-side in the console app and not currently exposed via a public API endpoint.
- The segment returns `null` for now, with the component structure in place for future implementation.
- When an API endpoint becomes available: calls `opencodeApi.fetchRateLimits(api)`, renders mini progress bars for each window via `progressBar.render()`:
  ```
  5h: ▓░░░░░░░░░ 23% | 7d: ▓▓▓▓░░░░░░ 41% | 30d: █░░░░░░░░░ 12%
  ```
- Each bar uses the same color thresholds as ContextSegment (green/yellow/red)
- Returns `null` if not a Go subscriber, API unavailable, or auth token absent

## Installation

### Development (local clone)

```bash
git clone https://github.com/cpolzer/opencode-statusline-plugin ~/develop/open_source/opencode-statusline-plugin
```

Add to your `opencode.json` (global or project-scoped):

```json
{
  "plugin": ["~/develop/open_source/opencode-statusline-plugin/src/index.ts"]
}
```

### Production (npm package)

```bash
opencode plugin add @hai-fai-solutions/opencode-statusline-plugin
```

Or manually in `opencode.json`:

```json
{
  "plugin": ["@hai-fai-solutions/opencode-statusline-plugin"]
}
```

### Global vs project-scoped

| Location | Scope |
|----------|-------|
| `~/.config/opencode/opencode.json` | All projects |
| `<project>/opencode.json` | Single project only |
| `~/.config/opencode/plugins/*.ts` | Auto-discovered, no config needed |

### Documentation

The following documentation files must be created:

| File | Purpose |
|------|---------|
| `README.md` | Installation, usage, segment overview, screenshots, contributing guide |
| `ARCHITECTURE.md` | File structure, adapter/segment/util layer design, data flow, extension guide for adding new segments |
| `CONTRIBUTORS.md` | How to contribute, coding conventions (follows opencode AGENTS.md style), PR requirements, testing guidelines |
| `AGENTS.md` | AI-specific instructions for this repo — coding style, Effect conventions, SolidJS patterns, testing approach |

## Error Handling

- All segments return `null` when data is unavailable
- External calls (git, GitHub API, rate limits) wrapped in try/catch
- No `try/catch` at the top level — errors are handled per-segment
- Graceful degradation: if one segment fails, others continue rendering

## Testing Strategy

- Test each adapter in isolation with mocked inputs (no network, no filesystem)
- Test each segment component in isolation with mocked `TuiPluginApi`
- Test `StatusLine` composition: verify spacer layout, segment ordering, and that null segments don't break the row
- Verify progress bar color thresholds (green/yellow/red boundaries)
- Verify git caching logic (stale detection, cache file format)
- Verify null returns for missing data across all segments
- Verify DurationSegment format switching at 60-minute boundary
- Verify ModelSegment variant display (`[model]` vs `[model:variant]`)
- Verify all four documentation files exist and are consistent with the codebase
