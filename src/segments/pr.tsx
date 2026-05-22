/** @jsxImportSource solid-js */
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { createResource, Show } from "solid-js"
import { getRemote } from "../adapters/git"
import { fetchOpenPr } from "../adapters/github"

async function fetchPr(api: TuiPluginApi) {
  const remote = getRemote(api)
  if (!remote) return null
  const branch = api.state.vcs?.branch
  if (!branch) return null
  return fetchOpenPr(remote.owner, remote.repo, branch)
}

export function PrSegment(props: { api: TuiPluginApi }) {
  const theme = () => props.api.theme.current
  const [pr] = createResource(() => fetchPr(props.api))

  return (
    <Show when={pr()}>
      <text fg={theme().accent}>#{pr()!.number}</text>
    </Show>
  )
}
