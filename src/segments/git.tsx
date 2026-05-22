/** @jsxImportSource solid-js */
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, createSignal, onCleanup, Show } from "solid-js"
import { getDiffStats } from "../adapters/git"

export function GitSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const branch = createMemo(() => props.api.state.vcs?.branch)
  const [stats, setStats] = createSignal<{ staged: number; modified: number } | null>(null)

  const refreshStats = async () => {
    if (!branch()) return
    const result = await getDiffStats(props.api)
    if (result) setStats(result)
  }

  refreshStats()
  const interval = setInterval(refreshStats, 5000)
  onCleanup(() => clearInterval(interval))

  return (
    <Show when={branch()}>
      <text fg={theme().textMuted}>
        {branch()}
        <Show when={stats()}>
          {" "}
          +{stats()!.staged} ~{stats()!.modified}
        </Show>
      </text>
    </Show>
  )
}
