/** @jsxImportSource solid-js */
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createSignal, onCleanup, Show } from "solid-js"
import { getSessionDurationMs } from "../adapters/session"
import { format } from "../util/time-format"

export function DurationSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const [elapsed, setElapsed] = createSignal<number | null>(null)

  const tick = () => setElapsed(getSessionDurationMs(props.api))

  tick()
  const interval = setInterval(tick, 1000)
  onCleanup(() => clearInterval(interval))

  return (
    <Show when={elapsed() != null}>
      <text fg={theme().textMuted}>{format(elapsed()!)}</text>
    </Show>
  )
}
