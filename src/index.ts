/** @jsxImportSource solid-js */
import { StatusLine } from "./statusline"
import type { TuiPlugin } from "@opencode-ai/plugin/tui"

export const tui: TuiPlugin = async (api) => {
  api.slots.register({
    order: 1,
    slots: {
      app_bottom() {
        return <StatusLine api={api} />
      },
    },
  })
}
