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
