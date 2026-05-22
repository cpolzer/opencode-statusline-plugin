/** @jsxImportSource solid-js */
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
