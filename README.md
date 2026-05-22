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
