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
