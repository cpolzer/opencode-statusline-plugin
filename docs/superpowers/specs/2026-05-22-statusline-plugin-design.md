# Status Line Plugin Design

**Date:** 2026-05-22
**Author:** Hai-Fai Solutions
**Repository:** https://github.com/cpolzer/opencode-statusline-plugin

## Overview

A TUI plugin for OpenCode that renders a configurable status line in the `app_bottom` slot, displaying real-time session metrics: model, context usage, cost, duration, git status, open PR, and rate limits.

## Architecture

### Plugin Entry

Single file `statusline.ts` registered as a TUI plugin. Uses `api.slots.register()` to render into the `app_bottom` slot with `order: 1` (higher priority than built-in which-key).

```ts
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

### Component Hierarchy

```
StatusLine (app_bottom slot, full-width row, gap={2})
├── ModelSegment        [claude-sonnet-4]
├── ContextSegment      ▓▓░░░░░░░░ 12%
├── CostSegment         $0.42
├── DurationSegment     3m 12s
├── <box flexGrow={1} />  (spacer — pushes remaining segments right)
├── GitSegment          main +2 ~1
├── PrSegment           #1234
└── RateLimitSegment    5h: 23% 7d: 41%
```

Segments are separated by the container's `gap={2}` spacing. No explicit dividers — spacing provides visual separation.

### Segment Pattern

Each segment is a standalone SolidJS component:
- Receives `{ api: TuiPluginApi }` as props
- Uses `createMemo` for reactive derived state from `api.state` and `api.tuiConfig`
- Uses `createResource` for async HTTP calls (GitHub API, rate limits)
- Uses `Bun.spawn()` for local shell commands (git diff)
- Returns `null` when data is unavailable (graceful degradation)
- Uses `api.theme.current` for color access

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

- Reads the current session's active model from the latest assistant message
- Looks up the display name from `api.state.provider`
- Renders: `[model-name]`
- Returns `null` if no session or no model selected

### ContextSegment

- Aggregates tokens from all assistant messages in the current session
- Calculates percentage against `model.limit.context`
- Renders a 10-character progress bar: `▓▓░░░░░░░░ 12%`
- Color thresholds:
  - Green (< 70%)
  - Yellow (70-89%)
  - Red (≥ 90%)
- Returns `null` before first API response

### CostSegment

- Reads `Session.cost` (cumulative USD)
- Renders: `$0.42`
- Returns `null` if cost is 0 or unavailable

### DurationSegment

- Tracks wall-clock time from `Session.time.created`
- Uses `setInterval` (1s) for live updates
- Format switches at thresholds:
  - Under 60 minutes: `3m 12s`
  - 60+ minutes: `1h 23m`
- Returns `null` if no active session

### GitSegment

- Branch: from `api.state.vcs?.branch`
- Staged/modified counts: via `Bun.spawn(["git", "diff", "--cached", "--numstat"])` and `Bun.spawn(["git", "diff", "--numstat"])`
- Cache: results stored in `/tmp/opencode-statusline-git-{session_id}.json` as `{ staged: N, modified: N, ts: epoch_ms }`. Stale detection: if file is missing or `Date.now() - ts > 5000`, re-run git commands and overwrite.
- Renders: `🌿 main +2 ~1` (emoji may not render in all terminals; no fallback needed — terminal renders as replacement character or blank)
- Returns `null` outside a git repo (detected by `api.state.vcs` being undefined)

### PrSegment

- **Scope: GitHub only.** GitLab, Bitbucket, and other providers are out of scope for this version.
- Parses git remote URL (SSH `git@github.com:owner/repo.git` → HTTPS `https://github.com/owner/repo`)
- Fetches `GET https://api.github.com/repos/{owner}/{repo}/pulls?head={owner}:{branch}&state=open`
- Renders: `#1234` (clickable via OSC 8 if terminal supports hyperlinks)
- Returns `null` if no git remote, no open PR, remote is not GitHub, or API request fails

### RateLimitSegment

- **Deferred until API is available.** The opencode Go rate limit data (5h rolling, weekly, monthly) is computed server-side in the console app and not currently exposed via a public API endpoint.
- The segment returns `null` for now, with the component structure in place for future implementation.
- When an API endpoint becomes available: HTTP call with auth token from `api.client`, renders `5h: 23% | 7d: 41% | 30d: 12%`
- Returns `null` if not a Go subscriber, API unavailable, or auth token absent

## Installation

### Local file (development)

```bash
cp statusline.ts ~/.config/opencode/plugins/statusline.ts
```

Auto-discovered — no config needed. Or explicitly in `opencode.json`:

```json
{
  "plugin": ["~/.config/opencode/plugins/statusline.ts"]
}
```

### NPM package (production)

Published as `@hai-fai-solutions/opencode-statusline-plugin` on npm. Add to `opencode.json`:

```json
{
  "plugin": ["@hai-fai-solutions/opencode-statusline-plugin"]
}
```

## Error Handling

- All segments return `null` when data is unavailable
- External calls (git, GitHub API, rate limits) wrapped in try/catch
- No `try/catch` at the top level — errors are handled per-segment
- Graceful degradation: if one segment fails, others continue rendering

## Testing Strategy

- Test each segment component in isolation with mocked `TuiPluginApi`
- Test `StatusLine` composition: verify spacer layout, segment ordering, and that null segments don't break the row
- Verify progress bar color thresholds (green/yellow/red boundaries)
- Verify git caching logic (stale detection, cache file format)
- Verify null returns for missing data across all segments
- Verify DurationSegment format switching at 60-minute boundary
