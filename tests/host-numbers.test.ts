import { expect, test } from "vitest"
import { numbersCSS } from "../src/host/numbers"
import { buildModel } from "../src/model/build"
import type { Marks } from "../src/model/marks"
import type { Model } from "../src/model/types"

const none: Marks = { version: 1, marks: {} }
const model = buildModel({
  users: [
    { id: "msg_1", created: 1, text: "one", files: 0 },
    { id: "msg_2", created: 2, text: 'two "}; body{display:none}', files: 0 },
  ],
  compactions: [],
  pending: [{ id: "msg_3", delivery: "steer", text: "three" }],
  child: false,
})

test("emits one rule per waypoint with its number", () => {
  const css = numbersCSS(model, none)
  expect(css).toContain('[id="message-msg_1"]::before{content:"1"}')
  expect(css).toContain('[id="message-msg_2"]::before{content:"2"}')
})

test("a pending prompt gets no number", () => {
  expect(numbersCSS(model, none)).not.toContain("msg_3")
})

test("marked waypoints carry their colour variable", () => {
  const css = numbersCSS(model, { version: 1, marks: { msg_2: "green" } })
  expect(css).toContain('[id="message-msg_2"]::before{content:"2";--wp-mark:var(--wp-green);--wp-mark-fg:var(--wp-on-green)}')
  expect(css).toContain('[id="message-msg_1"]::before{content:"1"}')
})

test("a mark with an unknown colour is ignored", () => {
  const marks = { version: 1, marks: { msg_1: "red;}body{display:none}" } } as unknown as Marks
  const css = numbersCSS(model, marks)
  expect(css).toContain('[id="message-msg_1"]::before{content:"1"}')
  expect(css).not.toContain("display:none")
})

test("message text never reaches the stylesheet", () => {
  expect(numbersCSS(model, none)).not.toContain("body{")
})

test("never emits an id that is not plain", () => {
  const forged: Model = { items: [{ kind: "waypoint", id: 'x"]{}*{display:none}', number: 1, created: 1, preview: "", files: 0 }], count: 1, numbers: new Map([['x"]{}*{display:none}', 1]]) }
  const css = numbersCSS(forged, none)
  expect(css).not.toContain('x"')
  expect(css).not.toContain("display:none")
})

test("the badge is positioned absolutely so it cannot change the height of a row", () => {
  const css = numbersCSS(model, none)
  expect(css).toMatch(/\[data-timeline-row="UserMessage"\]\[id\^="message-"\]\{position:relative\}/)
  expect(css).toMatch(/\[data-timeline-row="UserMessage"\]\[id\^="message-"\]::before\{[^}]*position:absolute/)
})

test("an empty model emits no per-message rule", () => {
  const css = numbersCSS(buildModel({ users: [], compactions: [], pending: [], child: false }), none)
  expect(css).not.toContain('[id="message-')
})
