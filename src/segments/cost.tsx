/** @jsxImportSource solid-js */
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
