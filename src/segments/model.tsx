/** @jsxImportSource solid-js */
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
