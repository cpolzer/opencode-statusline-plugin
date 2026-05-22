/** @jsxImportSource solid-js */
import type { TuiPluginApi } from "@opencode-ai/plugin/tui"
import { ModelSegment } from "./segments/model"
import { ContextSegment } from "./segments/context"
import { CostSegment } from "./segments/cost"
import { DurationSegment } from "./segments/duration"
import { GitSegment } from "./segments/git"
import { PrSegment } from "./segments/pr"
import { RateLimitSegment } from "./segments/ratelimit"

export function StatusLine(props: { api: TuiPluginApi }) {
  return (
    <box width="100%" flexDirection="row" gap={2} paddingLeft={2} paddingRight={2}>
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
