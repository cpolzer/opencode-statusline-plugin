const BAR_WIDTH = 10
const FILLED_CHAR = "▓"
const EMPTY_CHAR = "░"

export function render(pct: number): string {
  const clamped = Math.max(0, Math.min(100, pct))
  const filled = Math.round((clamped * BAR_WIDTH) / 100)
  const empty = BAR_WIDTH - filled
  return FILLED_CHAR.repeat(filled) + EMPTY_CHAR.repeat(empty)
}

export type BarColor = "green" | "yellow" | "red"

export function color(pct: number): BarColor {
  if (pct >= 90) return "red"
  if (pct >= 70) return "yellow"
  return "green"
}
