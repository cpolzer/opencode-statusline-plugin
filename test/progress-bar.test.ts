import { describe, it, expect } from "vitest"
import { render, color } from "../src/util/progress-bar"

describe("progress-bar", () => {
  describe("render", () => {
    it("renders empty bar at 0%", () => {
      expect(render(0)).toBe("░░░░░░░░░░")
    })
    it("renders full bar at 100%", () => {
      expect(render(100)).toBe("▓▓▓▓▓▓▓▓▓▓")
    })
    it("renders partial bar at 30%", () => {
      expect(render(30)).toBe("▓▓▓░░░░░░░")
    })
    it("caps at 100%", () => {
      expect(render(150)).toBe("▓▓▓▓▓▓▓▓▓▓")
    })
    it("handles negative as 0%", () => {
      expect(render(-10)).toBe("░░░░░░░░░░")
    })
  })

  describe("color", () => {
    it("returns green for < 70%", () => {
      expect(color(69)).toBe("green")
    })
    it("returns yellow for 70-89%", () => {
      expect(color(70)).toBe("yellow")
      expect(color(89)).toBe("yellow")
    })
    it("returns red for >= 90%", () => {
      expect(color(90)).toBe("red")
      expect(color(100)).toBe("red")
    })
  })
})
