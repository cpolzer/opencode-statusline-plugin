# Status Line Plugin Design

**Date:** 2026-05-22
**Author:** Chris Polzer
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
StatusLine (app_bottom slot, full-width row)
├── ModelSegment        [claude-sonnet-4]
├── ContextSegment      ▓▓░░░░░░░░ 12%
├── CostSegment         $0.42
├── DurationSegment     3m 12s
├── <box flexGrow={1} />  (spacer)
├── GitSegment          main +2 ~1
├── PrSegment           #1234
└── RateLimitSegment    5h: 23% 7d: 41%
```

### Segment Pattern

Each segment is a standalone SolidJS component:
- Receives `{ api: TuiPluginApi }` as props
- Uses `createMemo` for reactive derived state
- Uses `createResource` or `Bun.spawn()` for async data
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

OpenCode does not expose `context_window.used_percentage` directly. Must be calculated:

```
total_input = Σ(input + cache.read + cache.write) across all assistant messages
total_output = Σ(output) across all assistant messages
context_size = model.limit.context
used_pct = (total_input / context_size) * 100
```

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
- Renders: `3m 12s` (minutes + seconds)
- Returns `null` if no active session

### GitSegment

- Branch: from `api.state.vcs?.branch`
- Staged/modified counts: via `Bun.spawn(["git", "diff", ...])`
- Cache: stores git diff results in a temp file keyed by `session_id`, refreshes every 5 seconds
- Renders: `🌿 main +2 ~1`
- Returns `null` outside a git repo

### PrSegment

- Parses git remote URL (SSH → HTTPS conversion)
- Fetches `GET https://api.github.com/repos/{owner}/{repo}/pulls?head={branch}&state=open`
- Renders: `#1234` (clickable via OSC 8 if terminal supports hyperlinks)
- Returns `null` if no git remote, no open PR, or not on GitHub

### RateLimitSegment

- HTTP call to opencode Go subscription API
- Requires authentication token from session
- Renders: `5h: 23% | 7d: 41% | 30d: 12%`
- Returns `null` if not a Go subscriber or API unavailable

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

```json
{
  "plugin": ["opencode-statusline-plugin"]
}
```

## Error Handling

- All segments return `null` when data is unavailable
- External calls (git, GitHub API, rate limits) wrapped in try/catch
- No `try/catch` at the top level — errors are handled per-segment
- Graceful degradation: if one segment fails, others continue rendering

## Testing Strategy

- Test each segment component in isolation
- Mock `TuiPluginApi` with stub data
- Verify progress bar color thresholds
- Verify git caching logic (stale detection)
- Verify null returns for missing data
