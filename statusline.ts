import type { TuiPlugin, TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createMemo, Show, Switch, Match } from "solid-js"
import { Global } from "@opencode-ai/core/global"

// ── Segments ────────────────────────────────────────────────────────────────

function ModelSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const model = createMemo(() => {
    const config = props.api.tuiConfig
    const providers = props.api.state.provider
    if (providers.length === 0) return null
    const first = providers[0]
    const models = Object.values(first.models)
    if (models.length === 0) return null
    return `[${models[0].name}]`
  })

  return (
    <Show when={model()}>
      <text fg={theme().text}>{model()}</text>
    </Show>
  )
}

function ContextSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return null
}

function CostSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return null
}

function DurationSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return null
}

function GitSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const info = createMemo(() => {
    const branch = props.api.state.vcs?.branch
    if (!branch) return null
    return { branch }
  })

  return (
    <Show when={info()}>
      <text fg={theme().textMuted}>🌿 {info()!.branch}</text>
    </Show>
  )
}

function PrSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return null
}

function RateLimitSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return null
}

// ── Main View ───────────────────────────────────────────────────────────────

function View(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current

  return (
    <box
      width="100%"
      paddingTop={0}
      paddingBottom={0}
      paddingLeft={2}
      paddingRight={2}
      flexDirection="row"
      flexShrink={0}
      gap={2}
    >
      <ModelSegment api={props.api} />
      <ContextSegment api={props.api} />
      <CostSegment api={props.api} />
      <DurationSegment api={props.api} />
      <box flexGrow={1} />
      <GitSegment api={props.api} />
      <PrSegment api={props.api} />
      <RateLimitSegment api={props.api} />
    </box>
  )
}

// ── Plugin Entry ────────────────────────────────────────────────────────────

export const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 1,
    slots: {
      app_bottom() {
        return <View api={api} />
      },
    },
  })
}
