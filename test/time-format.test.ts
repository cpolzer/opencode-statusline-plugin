import { describe, it, expect } from "vitest"
import { format } from "../src/util/time-format"

describe("time-format", () => {
  it("formats seconds", () => {
    expect(format(12000)).toBe("0m 12s")
  })
  it("formats minutes and seconds", () => {
    expect(format(192000)).toBe("3m 12s")
  })
  it("switches to hours at 60 minutes", () => {
    expect(format(3600000)).toBe("1h 0m")
  })
  it("formats hours and minutes", () => {
    expect(format(5100000)).toBe("1h 25m")
  })
  it("handles zero", () => {
    expect(format(0)).toBe("0m 0s")
  })
})
