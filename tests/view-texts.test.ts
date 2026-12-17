import { expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import type { Item } from "../src/model/types"
import type { Gap } from "../src/model/window"
import { MARK_COLORS } from "../src/model/marks"
import { MARK_HEX } from "../src/view/colors"
import { compactionHelp, dayHelp, gapHelp, squareHelp } from "../src/view/texts"
import { fakeTexts, NOW } from "./fixtures/ui"

type Waypoint = Extract<Item, { kind: "waypoint" }>
const x = fakeTexts()
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).getTime()
const waypoint = (extra: Partial<Waypoint> = {}): Waypoint => ({ kind: "waypoint", id: "msg_7", number: 7, created: NOW, preview: "Can we make it async?", files: 0, ...extra })

test("square help has number, time and preview", () => {
  expect(squareHelp(x, waypoint())).toBe("#7 · 14:32 — Can we make it async?")
  expect(squareHelp(x, waypoint({ created: at(15, 9, 5) }))).toBe("#7 · Dec 15, 09:05 — Can we make it async?")
})

test("square help puts the attachments on a second line", () => {
  expect(squareHelp(x, waypoint({ files: 2 }))).toBe("#7 · 14:32 — Can we make it async?\n2 attachments")
})

test('attachment-only message says "1 attachment"', () => {
  expect(squareHelp(x, waypoint({ preview: "", files: 1 }))).toBe("#7 · 14:32\n1 attachment")
})

test("square help without a time keeps the number and the preview", () => {
  expect(squareHelp(x, waypoint({ created: Number.NaN }))).toBe("#7 — Can we make it async?")
})

test("help never contains a newline from the message", () => {
  const model = buildModel({
    users: [{ id: "msg_1", created: NOW, text: "first line\n\nsecond line\r\n\tthird", files: 3 }],
    compactions: [],
    pending: [],
    child: false,
  })
  const help = squareHelp(x, model.items[0] as Waypoint)
  expect(help.split("\n")).toEqual(["#1 · 14:32 — first line second line third", "3 attachments"])
})

const gap = (extra: Partial<Gap["hides"]> = {}): Gap => ({
  kind: "gap",
  id: "head",
  from: 2,
  to: 38,
  target: 37,
  hides: { days: 0, compactions: 0, marked: 0, colors: [], first: at(14, 10), last: at(15, 18), ...extra },
})

test("gap help says which messages it hides and what goes with them", () => {
  expect(gapHelp(x, gap(), false)).toBe("Show messages 2 to 38")
  expect(gapHelp(x, gap({ marked: 1, compactions: 2 }), false)).toBe("Show messages 2 to 38 · 1 marked · 2 compactions")
})

test("gap help gives the dates only in a session of several days", () => {
  expect(gapHelp(x, gap({ marked: 3 }), true)).toBe("Show messages 2 to 38 · Dec 14 – Dec 15 · 3 marked")
})

test("day help is the day's word or its date", () => {
  expect(dayHelp(x, { kind: "day", id: "msg_1", created: at(15, 8) })).toBe("Yesterday")
  expect(dayHelp(x, { kind: "day", id: "msg_1", created: at(3, 8) })).toBe("Dec 3")
})

test("compaction help says how and when, or that it is running", () => {
  expect(compactionHelp(x, { kind: "compaction", id: "cmp_1", created: at(16, 9, 41), status: "completed", reason: "auto" })).toBe("Context compacted automatically · 09:41")
  expect(compactionHelp(x, { kind: "compaction", id: "cmp_1", created: at(16, 9, 41), status: "completed", reason: "manual" })).toBe("Context compacted manually · 09:41")
  expect(compactionHelp(x, { kind: "compaction", id: "cmp_1", created: at(16, 9, 41), status: "running", reason: "auto" })).toBe("Compacting the context…")
})

/** WCAG 2 relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (light! + 0.05) / (dark! + 0.05)
}

test("the contrast check is the WCAG one", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5)
  expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2)
})

test("every mark colour reads at 4.5:1", () => {
  expect(Object.keys(MARK_HEX).sort()).toEqual([...MARK_COLORS].sort())
  expect(MARK_HEX).toEqual({
    red: { fill: "#e5484d", text: "#141414" },
    orange: { fill: "#f76b15", text: "#141414" },
    green: { fill: "#30a46c", text: "#141414" },
    blue: { fill: "#3e63dd", text: "#ffffff" },
    purple: { fill: "#8e4ec6", text: "#ffffff" },
  })
  for (const color of MARK_COLORS) expect(contrast(MARK_HEX[color].fill, MARK_HEX[color].text), color).toBeGreaterThanOrEqual(4.5)
})
