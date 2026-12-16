// @vitest-environment jsdom
import { createStore } from "solid-js/store"
import { render } from "solid-js/web"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { buildModel } from "../src/model/build"
import { withDays } from "../src/model/days"
import type { MarkColor, Marks } from "../src/model/marks"
import type { MessageID } from "../src/model/types"
import css from "../src/ui/rail.css?inline"
import { PREVIEW_DELAY, Rail, type RailProps } from "../src/ui/Rail"

const model = buildModel({
  users: [
    { id: "msg_1", created: 1000, text: "first question", files: 0 },
    { id: "msg_2", created: 2000, text: '<img src=x onerror=alert(1)> "quoted"', files: 0 },
    { id: "msg_3", created: 4000, text: "", files: 2 },
    { id: "msg_4", created: 5000, text: "x".repeat(5000), files: 0 },
  ],
  compactions: [{ id: "msg_c", created: 3000, status: "completed", reason: "auto" }],
  pending: [{ id: "msg_5", delivery: "queue", text: "later" }],
  child: false,
})
const none: Marks = { version: 1, marks: {} }
const words: Record<string, string> = {
  "rail.label": "Your messages",
  "square.label": "Message {{number}}",
  "square.pending.steer": "Will be sent as soon as the agent can take it",
  "square.pending.queue": "Queued",
  "preview.reply": "Reply",
  "compaction.auto": "Context compacted automatically · {{time}}",
  "compaction.manual": "Context compacted manually · {{time}}",
  "compaction.running": "Compacting the context…",
  "mark.menu": "Mark message {{number}}",
  "mark.red": "Red",
  "mark.orange": "Orange",
  "mark.green": "Green",
  "mark.blue": "Blue",
  "mark.purple": "Purple",
  "mark.remove": "Remove mark",
  "filter.on": "Show only marked messages",
  "filter.off": "Show all messages",
  "gap.label": "Show messages {{from}} to {{to}}",
  "gap.marked.one": "{{count}} marked",
  "gap.marked.other": "{{count}} marked",
  "gap.compactions.one": "{{count}} compaction",
  "gap.compactions.other": "{{count}} compactions",
  back: "Go back to where you were",
  "jump.seeking": "Looking for message {{number}}…",
}
const t = (key: string, params: Record<string, string | number> = {}) => (words[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name]))
/** The app's own plural: the `.one` or the `.other` text of a key. Attachments are the only ones the fixture words leave out. */
const plural = (key: string, count: number) => (key === "preview.attachments" ? `${count} attachment${count === 1 ? "" : "s"}` : t(`${key}.${count === 1 ? "one" : "other"}`, { count }))

let dispose: (() => void) | undefined
function mount(overrides: Partial<RailProps> = {}) {
  const calls = { jump: [] as MessageID[], cancel: 0, back: 0, mark: [] as [MessageID, MarkColor | undefined][], toggle: 0 }
  const [props, setProps] = createStore<RailProps>({
    items: model.items,
    marks: none,
    active: "msg_2",
    activeNumber: 2,
    box: { top: 116, height: 531, right: 28, left: 28, roomLeft: 248, roomRight: 248 },
    compact: false,
    side: "left",
    canGoBack: false,
    hasMarks: false,
    onlyMarked: false,
    seeking: undefined,
    reply: () => undefined,
    t,
    plural,
    time: (created) => `t${created}`,
    day: (created) => `d${created}`,
    span: (from, to) => `s${from}-${to}`,
    onJump: (id) => calls.jump.push(id),
    onCancelJump: () => calls.cancel++,
    onBack: () => calls.back++,
    onMark: (id, color) => calls.mark.push([id, color]),
    onToggleOnlyMarked: () => calls.toggle++,
    ...overrides,
  })
  dispose = render(() => <Rail {...props} />, document.body)
  const rail = document.querySelector<HTMLElement>(".wp-rail")!
  const square = (number: number) => [...rail.querySelectorAll<HTMLButtonElement>("button.wp-waypoint")].find((button) => button.textContent === String(number))!
  return { calls, setProps, rail, square }
}
const hover = (element: Element) => element.dispatchEvent(new MouseEvent("pointerenter"))
const leave = (element: Element) => element.dispatchEvent(new MouseEvent("pointerleave"))
const contextMenu = (element: Element) => element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
const key = (element: Element, name: string, init: KeyboardEventInit = {}) => element.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }))

/**
 * Chromium, in a window that has focus, blurs the focused element just before it is removed:
 * a focusout with no related target, with the page's body already the active element. jsdom
 * removes it in silence. Tests that depend on the difference run once each way.
 */
function blurBeforeRemoval(): () => void {
  const leave = (node: Node) => {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body && node.contains(active)) active.blur()
  }
  const removeChild = Node.prototype.removeChild
  const replaceChild = Node.prototype.replaceChild
  const remove = Element.prototype.remove
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    leave(child)
    return removeChild.call(this, child) as T
  }
  Node.prototype.replaceChild = function <T extends Node>(this: Node, node: Node, child: T): T {
    leave(child)
    return replaceChild.call(this, node, child) as T
  }
  Element.prototype.remove = function (this: Element) {
    leave(this)
    remove.call(this)
  }
  return () => {
    Node.prototype.removeChild = removeChild
    Node.prototype.replaceChild = replaceChild
    Element.prototype.remove = remove
  }
}
const engines: [string, () => () => void][] = [
  ["an engine that removes a focused element in silence", () => () => {}],
  ["an engine that blurs a focused element before removing it", blurBeforeRemoval],
]

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  document.body.replaceChildren()
  vi.useRealTimers()
})

test("renders one numbered button per waypoint, oldest first", () => {
  const { rail } = mount()
  expect([...rail.querySelectorAll("button.wp-waypoint")].map((button) => button.textContent)).toEqual(["1", "2", "3", "4"])
  expect(rail.getAttribute("aria-label")).toBe("Your messages")
})

test("each square is labelled with its number and the start of the message", () => {
  const { square } = mount()
  expect(square(1).getAttribute("aria-label")).toBe("Message 1: first question")
  expect(square(3).getAttribute("aria-label")).toBe("Message 3: 2 attachments")
})

test("the active waypoint has aria-current, and only it", () => {
  const { rail, square, setProps } = mount()
  expect(square(2).getAttribute("aria-current")).toBe("true")
  expect(rail.querySelectorAll('[aria-current="true"]')).toHaveLength(1)
  setProps("active", "msg_4")
  expect(square(4).getAttribute("aria-current")).toBe("true")
  expect(square(2).hasAttribute("aria-current")).toBe(false)
})

test("clicking a square calls onJump with its id", () => {
  const { square, calls } = mount()
  square(3).click()
  expect(calls.jump).toEqual(["msg_3"])
})

test("pending prompts are not buttons", () => {
  const { rail } = mount()
  const pending = rail.querySelector(".wp-pending")!
  expect(pending.tagName).toBe("SPAN")
  expect(pending.getAttribute("title")).toBe("Queued")
  expect(rail.querySelectorAll("button.wp-waypoint")).toHaveLength(4)
})

test("a compaction renders as a separator between its messages, with its title", () => {
  const { rail } = mount()
  const separator = rail.querySelector('[role="separator"]')!
  expect(separator.getAttribute("title")).toBe("Context compacted automatically · t3000")
  expect(separator.previousElementSibling?.textContent).toBe("2")
  expect(separator.nextElementSibling?.textContent).toBe("3")
  expect(separator.classList.contains("wp-running")).toBe(false)
})

test("a running compaction says so and pulses", () => {
  const running = buildModel({ users: [{ id: "msg_1", created: 1, text: "a", files: 0 }], compactions: [{ id: "msg_c", created: 2, status: "running", reason: "manual" }], pending: [], child: false })
  const { rail } = mount({ items: running.items, active: "msg_1" })
  const separator = rail.querySelector('[role="separator"]')!
  expect(separator.getAttribute("title")).toBe("Compacting the context…")
  expect(separator.classList.contains("wp-running")).toBe(true)
})

test("the seeking square says so, and a second click or Escape cancels the jump", () => {
  const { square, calls, rail } = mount({ seeking: "msg_1" })
  expect(square(1).classList.contains("wp-seeking")).toBe(true)
  expect(square(1).getAttribute("title")).toBe("Looking for message 1…")
  square(1).click()
  expect(calls.cancel).toBe(1)
  expect(calls.jump).toEqual([])
  key(rail, "Escape")
  expect(calls.cancel).toBe(2)
})

test("the back square only shows when there is somewhere to go back to", () => {
  const { rail, setProps, calls } = mount()
  expect(rail.querySelector(".wp-back")).toBeNull()
  setProps("canGoBack", true)
  const back = rail.querySelector<HTMLButtonElement>(".wp-back")!
  expect(back.getAttribute("aria-label")).toBe("Go back to where you were")
  back.click()
  expect(calls.back).toBe(1)
})

test("the filter square only shows when a mark exists and reflects aria-pressed", () => {
  const { rail, setProps, calls } = mount()
  expect(rail.querySelector(".wp-filter")).toBeNull()
  setProps({ hasMarks: true, marks: { version: 1, marks: { msg_1: "red" } } })
  const filter = rail.querySelector<HTMLButtonElement>(".wp-filter")!
  expect(filter.getAttribute("aria-pressed")).toBe("false")
  expect(filter.getAttribute("aria-label")).toBe("Show only marked messages")
  filter.click()
  expect(calls.toggle).toBe(1)
  setProps("onlyMarked", true)
  expect(filter.getAttribute("aria-pressed")).toBe("true")
  expect(filter.getAttribute("aria-label")).toBe("Show all messages")
})

test("a marked square carries its colour", () => {
  const { square } = mount({ marks: { version: 1, marks: { msg_3: "green" } } })
  expect(square(3).dataset.mark).toBe("green")
  expect(square(1).hasAttribute("data-mark")).toBe(false)
})

test("the context menu marks a waypoint and returns focus to it", () => {
  const { rail, square, calls } = mount()
  const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
  square(3).dispatchEvent(event)
  expect(event.defaultPrevented).toBe(true)
  const menu = rail.querySelector('[role="menu"]')!
  expect(menu.getAttribute("aria-label")).toBe("Mark message 3")
  expect([...menu.querySelectorAll('[role="menuitemradio"]')].map((item) => item.getAttribute("aria-label"))).toEqual(["Red", "Orange", "Green", "Blue", "Purple"])
  expect(menu.contains(document.activeElement)).toBe(true)
  menu.querySelector<HTMLButtonElement>('[aria-label="Blue"]')!.click()
  expect(calls.mark).toEqual([["msg_3", "blue"]])
  expect(rail.querySelector('[role="menu"]')).toBeNull()
  expect(document.activeElement).toBe(square(3))
})

test("the menu of a marked waypoint shows its colour and can remove the mark", () => {
  const { rail, square, calls } = mount({ marks: { version: 1, marks: { msg_1: "red" } }, hasMarks: true })
  contextMenu(square(1))
  const menu = rail.querySelector('[role="menu"]')!
  expect(menu.querySelector('[aria-label="Red"]')!.getAttribute("aria-checked")).toBe("true")
  expect(menu.querySelector('[aria-label="Blue"]')!.getAttribute("aria-checked")).toBe("false")
  ;[...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')].find((item) => item.textContent === "Remove mark")!.click()
  expect(calls.mark).toEqual([["msg_1", undefined]])
})

test("an unmarked waypoint has nothing to remove", () => {
  const { rail, square } = mount()
  contextMenu(square(1))
  expect(rail.querySelector('[role="menu"] [role="menuitem"]')).toBeNull()
})

test("the keyboard opens the mark menu", () => {
  const { rail, square } = mount()
  key(square(2), "F10", { shiftKey: true })
  expect(rail.querySelector('[role="menu"]')!.getAttribute("aria-label")).toBe("Mark message 2")
  key(rail.querySelector('[role="menu"]')!, "Escape")
  key(square(2), "ContextMenu")
  expect(rail.querySelector('[role="menu"]')).not.toBeNull()
})

test("Escape closes the mark menu without marking", () => {
  const { rail, square, calls } = mount()
  contextMenu(square(2))
  key(rail.querySelector('[role="menu"]')!, "Escape")
  expect(rail.querySelector('[role="menu"]')).toBeNull()
  expect(calls.mark).toEqual([])
  expect(calls.cancel).toBe(0)
  expect(document.activeElement).toBe(square(2))
})

test("pressing outside the mark menu closes it", () => {
  const { rail, square } = mount()
  contextMenu(square(2))
  document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
  expect(rail.querySelector('[role="menu"]')).toBeNull()
})

test("the preview appears after a moment and goes when the pointer leaves", () => {
  const { rail, square } = mount()
  hover(square(1))
  expect(rail.querySelector(".wp-preview")).toBeNull()
  vi.advanceTimersByTime(PREVIEW_DELAY)
  const card = rail.querySelector(".wp-preview")!
  expect(card.querySelector(".wp-preview-head")!.textContent).toBe("#1 · t1000")
  expect(card.querySelector(".wp-preview-text")!.textContent).toBe("first question")
  leave(square(1))
  expect(rail.querySelector(".wp-preview")).toBeNull()
})

test("a square that was only brushed past shows no preview", () => {
  const { rail, square } = mount()
  hover(square(1))
  vi.advanceTimersByTime(PREVIEW_DELAY - 10)
  leave(square(1))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview")).toBeNull()
})

test("keyboard focus shows the preview at once", () => {
  const { rail, square } = mount()
  square(1).dispatchEvent(new FocusEvent("focus"))
  expect(rail.querySelector(".wp-preview")).not.toBeNull()
  square(1).dispatchEvent(new FocusEvent("blur"))
  expect(rail.querySelector(".wp-preview")).toBeNull()
})

test("the preview shows hostile text literally and creates no elements from it", () => {
  const { rail, square } = mount()
  hover(square(2))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  const card = rail.querySelector(".wp-preview")!
  expect(card.querySelector("img")).toBeNull()
  expect(card.querySelector(".wp-preview-text")!.textContent).toBe('<img src=x onerror=alert(1)> "quoted"')
})

test("an attachment-only waypoint previews the attachment count", () => {
  const { rail, square } = mount()
  hover(square(3))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview-text")!.textContent).toBe("2 attachments")
})

test("the preview shows the start of the reply when it is loaded", () => {
  const { rail, square } = mount({ reply: (id) => (id === "msg_1" ? "<b>Sure</b>, here it is" : undefined) })
  hover(square(1))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  const reply = rail.querySelector(".wp-preview-reply")!
  expect(reply.querySelector("b")).toBeNull()
  expect(reply.textContent).toBe("Reply<b>Sure</b>, here it is")
  leave(square(1))
  hover(square(4))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview-reply")).toBeNull()
})

test("a very long single line stays inside the card", () => {
  const { rail, square } = mount()
  hover(square(4))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview-text")!.textContent!.length).toBeLessThanOrEqual(281)
  expect(css).toMatch(/\.wp-preview\s*\{[^}]*max-width\s*:/)
  expect(css).toMatch(/\.wp-preview-text\s*,\s*\.wp-preview-reply\s*\{[^}]*overflow-wrap\s*:\s*anywhere/)
})

test("no preview while the mark menu is open", () => {
  const { rail, square } = mount()
  contextMenu(square(2))
  hover(square(1))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview")).toBeNull()
})

/** Thirty messages: more than the strip shows at once. */
const long = buildModel({
  users: Array.from({ length: 30 }, (_, index) => ({ id: `m_${index + 1}`, created: (index + 1) * 1000, text: `message ${index + 1}`, files: 0 })),
  compactions: [],
  pending: [],
  child: false,
})
const mountLong = (overrides: Partial<RailProps> = {}) => {
  const mounted = mount({ items: long.items, active: "m_15", ...overrides })
  const block = mounted.rail.querySelector<HTMLElement>(".wp-block")!
  const shown = () => [...mounted.rail.querySelectorAll(".wp-list > *")].map((element) => element.textContent).join(" ")
  const gap = (index: number) => mounted.rail.querySelectorAll<HTMLButtonElement>("button.wp-gap")[index]!
  const wheel = (deltaY: number, deltaMode = 0) => {
    const event = new WheelEvent("wheel", { deltaY, deltaMode, bubbles: true, cancelable: true })
    block.dispatchEvent(event)
    return event
  }
  return { ...mounted, block, shown, gap, wheel }
}

test("a long session shows nine slots around the message being read", () => {
  const { shown, rail } = mountLong()
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  expect(rail.querySelectorAll("button.wp-waypoint")).toHaveLength(7)
})

test("a session that fits shows every message and no gap", () => {
  const { rail } = mount()
  expect(rail.querySelectorAll("button.wp-waypoint")).toHaveLength(4)
  expect(rail.querySelector(".wp-gap")).toBeNull()
})

test("a gap says which messages it hides, and is not in the tab order", () => {
  const { gap } = mountLong()
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12")
  expect(gap(0).dataset.from).toBe("2")
  expect(gap(0).dataset.to).toBe("12")
  expect(gap(1).getAttribute("aria-label")).toBe("Show messages 18 to 29")
  expect(gap(0).getAttribute("tabindex")).toBe("-1")
  expect(gap(0).classList.contains("wp-square")).toBe(false)
})

test("pressing a gap shows the messages next to the ones showing", () => {
  const { gap, shown, calls } = mountLong()
  gap(0).click()
  expect(shown()).toBe("1 … 8 9 10 11 12 … 30")
  gap(1).click()
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  gap(1).click()
  gap(1).click()
  gap(1).click()
  expect(shown()).toBe("1 … 24 25 26 27 28 29 30")
  expect(calls.jump).toEqual([])
})

test("the window follows the message being read", () => {
  const { setProps, shown } = mountLong()
  setProps("active", "m_20")
  expect(shown()).toBe("1 … 18 19 20 21 22 … 30")
  setProps("active", "m_2")
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
})

test("the window stays put while the pointer is over the strip, and catches up when it leaves", () => {
  const { setProps, shown, block } = mountLong()
  hover(block)
  setProps("active", "m_20")
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  leave(block)
  expect(shown()).toBe("1 … 18 19 20 21 22 … 30")
})

test("a window the user moved stays until the message being read changes", () => {
  const { setProps, shown, block, gap } = mountLong()
  hover(block)
  gap(0).click()
  leave(block)
  expect(shown()).toBe("1 … 8 9 10 11 12 … 30")
  setProps("active", "m_16")
  expect(shown()).toBe("1 … 14 15 16 17 18 … 30")
})

test("the wheel moves the window one message at a time", () => {
  const { shown, wheel } = mountLong()
  // A trackpad sends many small moves: they add up to 40 px before anything happens.
  expect(wheel(10).defaultPrevented).toBe(true)
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  wheel(20)
  wheel(20)
  expect(shown()).toBe("1 … 14 15 16 17 18 … 30")
  wheel(20)
  expect(shown()).toBe("1 … 14 15 16 17 18 … 30")
  // A mouse sends a whole notch at once, 100 px or more: still one message.
  wheel(120)
  expect(shown()).toBe("1 … 15 16 17 18 19 … 30")
  wheel(-100)
  wheel(-100)
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  // A mouse that reports lines.
  wheel(3, 1)
  expect(shown()).toBe("1 … 14 15 16 17 18 … 30")
})

test("the wheel stops at the ends and does nothing when every message shows", () => {
  const { shown, wheel } = mountLong()
  for (let notch = 0; notch < 40; notch++) wheel(-120)
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
  wheel(120)
  expect(shown()).toBe("1 … 4 5 6 7 8 … 30")
  for (let notch = 0; notch < 40; notch++) wheel(120)
  expect(shown()).toBe("1 … 24 25 26 27 28 29 30")
  dispose?.()
  document.body.replaceChildren()
  const short = mount()
  const event = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true })
  short.rail.querySelector(".wp-block")!.dispatchEvent(event)
  expect(event.defaultPrevented).toBe(false)
})

test("the arrows walk through every message, moving the window when the next one is hidden", () => {
  const { shown, square } = mountLong()
  square(17).focus()
  key(square(17), "ArrowDown")
  expect(shown()).toBe("1 … 16 17 18 19 20 … 30")
  expect(document.activeElement).toBe(square(18))
  key(square(18), "End")
  expect(document.activeElement).toBe(square(30))
  key(square(30), "ArrowUp")
  expect(document.activeElement).toBe(square(29))
  expect(shown()).toBe("1 … 24 25 26 27 28 29 30")
  key(square(29), "Home")
  expect(document.activeElement).toBe(square(1))
  key(square(1), "ArrowDown")
  expect(document.activeElement).toBe(square(2))
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
})

test("while the arrows are in use the window waits, and follows again once focus leaves the strip", () => {
  const { shown, square, setProps } = mountLong()
  square(17).focus()
  key(square(17), "ArrowDown")
  setProps("active", "m_3")
  expect(shown()).toBe("1 … 16 17 18 19 20 … 30")
  square(18).blur()
  setProps("active", "m_4")
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
})

test("a square that was clicked keeps focus without holding the window back", () => {
  const { shown, square, setProps, gap } = mountLong()
  gap(0).click()
  square(9).focus()
  square(9).click()
  setProps("active", "m_9")
  setProps("active", "m_22")
  expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
})

test("the one square in the tab order is always one that shows", () => {
  const { rail, gap } = mountLong()
  const tabbable = () => [...rail.querySelectorAll("button.wp-waypoint")].filter((button) => button.getAttribute("tabindex") === "0").map((button) => button.textContent)
  expect(tabbable()).toEqual(["15"])
  gap(0).click()
  expect(tabbable()).toEqual(["1"])
})

test("the preview and the menu go when their square leaves the window", () => {
  const { rail, square, wheel, setProps } = mountLong()
  const turn = (notches: number) => {
    for (let notch = 0; notch < Math.abs(notches); notch++) wheel(120 * Math.sign(notches))
  }
  hover(square(15))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(rail.querySelector(".wp-preview")).not.toBeNull()
  turn(4)
  expect(rail.querySelector("button.wp-waypoint[aria-current]")).toBeNull()
  expect(rail.querySelector(".wp-preview")).toBeNull()
  turn(-4)
  contextMenu(square(15))
  expect(rail.querySelector(".wp-menu")).not.toBeNull()
  // The message is gone from the session (a rewind): its menu goes with it.
  setProps("items", long.items.slice(0, 12))
  expect(rail.querySelector(".wp-menu")).toBeNull()
})

test("the window holds still while the mark menu is open, wherever the pointer is", () => {
  const { rail, square, setProps, shown, block } = mountLong()
  hover(block)
  // A jump made from the strip: the message being read changes while the pointer is on it.
  setProps({ active: "m_18", activeNumber: 18 })
  contextMenu(square(13))
  // On its way to the menu the pointer crosses the space between the strip and the card.
  leave(block)
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  expect(rail.querySelector(".wp-menu")).not.toBeNull()
  setProps({ active: "m_19", activeNumber: 19 })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  rail.querySelector<HTMLButtonElement>('[aria-label="Red"]')!.click()
  expect(rail.querySelector(".wp-menu")).toBeNull()
  // With the menu gone and the pointer away, the window catches up.
  expect(shown()).toBe("1 … 17 18 19 20 21 … 30")
})

test.each(engines)("a menu opened from the keyboard holds the window, and focus goes back to its square (%s)", (_name, engine) => {
  const restore = engine()
  try {
    const { rail, square, setProps, shown } = mountLong()
    key(document.body, "Tab")
    square(15).focus()
    key(square(15), "ContextMenu")
    expect(rail.querySelector(".wp-menu")!.contains(document.activeElement)).toBe(true)
    setProps({ active: "m_22", activeNumber: 22 })
    expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
    key(rail.querySelector(".wp-menu")!, "Escape")
    expect(rail.querySelector(".wp-menu")).toBeNull()
    // The keyboard is in use and focus is back on square 15: the window keeps it in place.
    expect(document.activeElement).toBe(square(15))
    expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
    square(15).blur()
    expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
  } finally {
    restore()
  }
})

test.each(engines)("picking a colour from the keyboard keeps focus on the square (%s)", (_name, engine) => {
  const restore = engine()
  try {
    const { rail, square, setProps, shown, calls } = mountLong()
    key(document.body, "Tab")
    square(15).focus()
    key(square(15), "ContextMenu")
    setProps({ active: "m_22", activeNumber: 22 })
    key(document.body, "Enter")
    rail.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
    expect(calls.mark).toEqual([["m_15", "green"]])
    expect(document.activeElement).toBe(square(15))
    expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  } finally {
    restore()
  }
})

test.each(engines)("removing a mark from the keyboard while only the marked ones show moves focus to the nearest square (%s)", (_name, engine) => {
  const restore = engine()
  try {
    const marked = long.items.filter((item) => item.kind === "waypoint" && item.number % 2 === 0)
    const marks: Marks = { version: 1, marks: Object.fromEntries(marked.map((item) => [item.id, "green" as MarkColor])) }
    const { rail, square, setProps, shown } = mountLong({ items: marked, marks, onlyMarked: true, hasMarks: true, active: "m_16", activeNumber: 16 })
    expect(shown()).toBe("2 … 12 14 16 18 20 … 30")
    key(document.body, "Tab")
    square(16).focus()
    key(square(16), "ContextMenu")
    // The app answers the removal by taking message 16 out of the filtered list while the menu is still closing.
    rail.querySelector<HTMLButtonElement>(".wp-remove")!.focus()
    setProps("items", marked.filter((item) => item.id !== "m_16"))
    expect(rail.querySelector(".wp-menu")).toBeNull()
    expect(rail.contains(document.activeElement)).toBe(true)
    expect(["14", "18"]).toContain(document.activeElement?.textContent)
  } finally {
    restore()
  }
})

test("a window that loses focus to another app does not let go of the strip", () => {
  const { square, setProps, shown } = mountLong()
  key(document.body, "Tab")
  square(15).focus()
  // The app's window is deactivated: the square is told it lost focus, but it is still the active element.
  square(15).dispatchEvent(new FocusEvent("focusout", { bubbles: true }))
  setProps({ active: "m_22", activeNumber: 22 })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  expect(document.activeElement).toBe(square(15))
})

test("keyboard focus that moves from a square to the back or filter square stops holding the window", () => {
  const { rail, square, setProps, shown } = mountLong({ canGoBack: true })
  key(document.body, "Tab")
  square(15).focus()
  setProps({ active: "m_22", activeNumber: 22 })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  key(square(15), "Tab", { shiftKey: true })
  rail.querySelector<HTMLButtonElement>(".wp-back")!.focus()
  expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
})

test("a square reached with Tab keeps the window still, so focus is never left on nothing", () => {
  const { square, setProps, shown } = mountLong()
  key(document.body, "Tab")
  square(15).focus()
  setProps({ active: "m_22", activeNumber: 22 })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  expect(document.activeElement).toBe(square(15))
  // Focus leaves the strip: the window catches up.
  square(15).blur()
  expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
})

test("going back to the mouse lets the window follow again, even with focus still on a square", () => {
  const { square, setProps, shown } = mountLong()
  key(document.body, "Tab")
  square(15).focus()
  setProps({ active: "m_22", activeNumber: 22 })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  // The wheel over the conversation: the keyboard is no longer what the user is using.
  document.body.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, bubbles: true }))
  expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
  key(document.body, "Tab")
  square(22).focus()
  setProps({ active: "m_3", activeNumber: 3 })
  expect(shown()).toBe("1 … 20 21 22 23 24 … 30")
  document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
})

test("when the square with keyboard focus goes away, focus moves to the nearest one that shows", () => {
  const { square, setProps, shown } = mountLong()
  key(document.body, "Tab")
  square(15).focus()
  // A rewind takes the last messages away, 15 among them.
  setProps("items", long.items.slice(0, 12))
  expect(shown()).toBe("1 … 6 7 8 9 10 11 12")
  expect(document.activeElement).toBe(square(12))
})

test("a square focused with the mouse that leaves the window takes no focus and opens no preview elsewhere", () => {
  const { rail, square, setProps, gap } = mountLong()
  document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
  gap(0).click()
  square(9).focus()
  leave(square(9))
  setProps({ active: "m_22", activeNumber: 22 })
  vi.advanceTimersByTime(PREVIEW_DELAY)
  expect(document.activeElement).toBe(document.body)
  expect(rail.querySelector(".wp-preview")).toBeNull()
})

test("a focused square that the wheel took out of the window does not stop the window from following", () => {
  const { square, setProps, shown, block, wheel } = mountLong()
  hover(block)
  square(17).focus()
  key(square(17), "ArrowDown")
  for (let notch = 0; notch < 8; notch++) wheel(120)
  leave(block)
  setProps({ active: "m_3", activeNumber: 3 })
  expect(shown()).toBe("1 2 3 4 5 6 7 … 30")
})

test("with only the marked messages showing, the window stays around the place being read", () => {
  const marked = long.items.filter((item) => item.kind === "waypoint" && item.number % 2 === 0)
  const { setProps, shown, gap } = mountLong({ items: marked, onlyMarked: true, hasMarks: true, active: "m_15", activeNumber: 15 })
  // Message 15 is not marked: the window goes around the last marked one before it, 14.
  expect(shown()).toBe("2 … 10 12 14 16 18 … 30")
  setProps({ active: "m_17", activeNumber: 17 })
  expect(shown()).toBe("2 … 12 14 16 18 20 … 30")
  setProps({ active: "m_4", activeNumber: 4 })
  expect(shown()).toBe("2 4 6 8 10 12 14 … 30")
  // Before the first marked message there is nothing to be around: the start.
  setProps({ active: "m_1", activeNumber: 1 })
  expect(shown()).toBe("2 4 6 8 10 12 14 … 30")
  // After browsing away, the next scroll brings the window back to the reading place, not to a stale one.
  gap(0).click()
  setProps({ active: "m_29", activeNumber: 29 })
  expect(shown()).toBe("2 … 18 20 22 24 26 28 30")
})

test("without the number of the message being read, the window stays where it was", () => {
  const marked = long.items.filter((item) => item.kind === "waypoint" && item.number % 2 === 0)
  const { setProps, shown } = mountLong({ items: marked, onlyMarked: true, hasMarks: true, active: "m_4", activeNumber: 4 })
  setProps({ active: undefined, activeNumber: undefined })
  expect(shown()).toBe("2 4 6 8 10 12 14 … 30")
})

test("a list that shrinks under a window far down does not break the strip", () => {
  const { setProps, shown, gap } = mountLong({ active: "m_30" })
  gap(0).click()
  setProps("items", long.items.slice(0, 12))
  expect(shown()).toBe("1 … 6 7 8 9 10 11 12")
  setProps("items", long.items.slice(0, 3))
  expect(shown()).toBe("1 2 3")
})

/** The four messages over three days: the second day starts at the compaction, the third at message 4. */
const days = withDays(model.items, (created) => Math.floor(created / 2500))

test("a day line shows where a new day starts, between the two squares and without being one", () => {
  const { rail, square } = mount({ items: days })
  const rows = [...rail.querySelectorAll(".wp-list > *")]
  const kinds = ["wp-waypoint", "wp-waypoint", "wp-day", "wp-compaction", "wp-waypoint", "wp-day", "wp-waypoint", "wp-pending"]
  expect(rows).toHaveLength(kinds.length)
  kinds.forEach((kind, index) => expect(rows[index]!.classList.contains(kind), `row ${index}`).toBe(true))
  const [first, second] = [...rail.querySelectorAll(".wp-day")]
  expect(first!.tagName).toBe("DIV")
  expect(first!.getAttribute("role")).toBe("separator")
  expect(first!.getAttribute("title")).toBe("d4000")
  expect(first!.getAttribute("aria-label")).toBe("d4000")
  expect(second!.getAttribute("title")).toBe("d5000")
  expect(first!.textContent).toBe("")
  expect(first!.hasAttribute("tabindex")).toBe(false)
  expect(rail.querySelectorAll("button.wp-waypoint")).toHaveLength(4)
  expect(square(3).getAttribute("aria-label")).toBe("Message 3: 2 attachments")
})

test("the arrows, Home and End step over the day lines", () => {
  const { rail, square } = mount({ items: days })
  expect([...rail.querySelectorAll("button.wp-waypoint")].map((button) => button.getAttribute("tabindex"))).toEqual(["-1", "0", "-1", "-1"])
  square(2).focus()
  key(square(2), "ArrowDown")
  expect(document.activeElement).toBe(square(3))
  key(square(3), "ArrowDown")
  expect(document.activeElement).toBe(square(4))
  key(square(4), "ArrowUp")
  expect(document.activeElement).toBe(square(3))
  key(square(3), "Home")
  expect(document.activeElement).toBe(square(1))
  key(square(1), "End")
  expect(document.activeElement).toBe(square(4))
})

test("a day line with a date that cannot be written has no empty label", () => {
  const { rail } = mount({ items: days, day: () => "" })
  const line = rail.querySelector(".wp-day")!
  expect(line.hasAttribute("title")).toBe(false)
  expect(line.hasAttribute("aria-label")).toBe(false)
})

/** The thirty messages over four days: a new one starts at messages 10, 20 and 30. */
const longDays = withDays(long.items, (created) => Math.floor(created / 10_000))
/** What a gap carries only when it hides something worth showing. */
const extras = (gap: HTMLElement) => ["data-days", "data-compactions", "data-marks"].filter((name) => gap.hasAttribute(name))
const dots = (gap: HTMLElement) => [1, 2, 3].map((dot) => gap.style.getPropertyValue(`--wp-dot-${dot}`))

test("a gap that hides the start of a day shows it, and says which dates it covers", () => {
  const { rail, gap, shown } = mountLong({ items: longDays })
  expect(shown()).toBe("1 … 13 14 15 16 17 … 30")
  expect(extras(gap(0))).toEqual(["data-days"])
  expect(gap(0).getAttribute("data-days")).toBe("")
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000")
  expect(gap(0).getAttribute("title")).toBe("Show messages 2 to 12 · s2000-12000")
  expect(dots(gap(0))).toEqual(["", "", ""])
  // The tail hides the days that start at 20 and at 30.
  expect(extras(gap(1))).toEqual(["data-days"])
  expect(gap(1).getAttribute("aria-label")).toBe("Show messages 18 to 29 · s18000-29000")
  // What it was before: its size comes from its text, and the real app reads that text.
  for (const button of rail.querySelectorAll<HTMLButtonElement>("button.wp-gap")) {
    expect(button.textContent).toBe("…")
    expect(button.getAttribute("tabindex")).toBe("-1")
  }
  expect(gap(0).dataset.from).toBe("2")
  expect(gap(0).dataset.to).toBe("12")
  // Shown, the day that starts at message 10 is a line again, between 9 and 10, and no longer the gap's.
  gap(0).click()
  expect(rail.querySelector(".wp-day")!.previousElementSibling!.textContent).toBe("9")
  expect(rail.querySelector(".wp-day")!.nextElementSibling!.textContent).toBe("10")
  expect(rail.querySelectorAll(".wp-day")).toHaveLength(1)
  expect(extras(gap(0))).toEqual([])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 7 · s2000-7000")
})

test("a gap shows the colours of the marked messages it hides, and counts them", () => {
  const { gap, setProps } = mountLong({ items: longDays, marks: { version: 1, marks: { m_3: "red", m_5: "blue" } }, hasMarks: true })
  expect(gap(0).getAttribute("data-marks")).toBe("red blue")
  // Three dots: the colours fill from the first one and the last colour repeats.
  expect(dots(gap(0))).toEqual(["var(--wp-red)", "var(--wp-blue)", "var(--wp-blue)"])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000 · 2 marked")
  expect(gap(0).textContent).toBe("…")
  expect(gap(1).hasAttribute("data-marks")).toBe(false)
  expect(dots(gap(1))).toEqual(["", "", ""])
  setProps("marks", { version: 1, marks: { m_3: "green" } })
  expect(gap(0).getAttribute("data-marks")).toBe("green")
  expect(dots(gap(0))).toEqual(["var(--wp-green)", "var(--wp-green)", "var(--wp-green)"])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000 · 1 marked")
  setProps("marks", { version: 1, marks: { m_3: "green", m_4: "purple", m_6: "orange", m_7: "red" } })
  expect(gap(0).getAttribute("data-marks")).toBe("green purple orange")
  expect(dots(gap(0))).toEqual(["var(--wp-green)", "var(--wp-purple)", "var(--wp-orange)"])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000 · 4 marked")
  // The marks go: so do the dots, and the gap reads as it did.
  setProps("marks", none)
  expect(extras(gap(0))).toEqual(["data-days"])
  expect(dots(gap(0))).toEqual(["", "", ""])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000")
})

test("a gap shows that it hides a compaction, and counts it", () => {
  const compacted = buildModel({
    users: Array.from({ length: 30 }, (_, index) => ({ id: `m_${index + 1}`, created: (index + 1) * 1000, text: `message ${index + 1}`, files: 0 })),
    compactions: [{ id: "m_c", created: 5_500, status: "completed", reason: "auto" }],
    pending: [],
    child: false,
  })
  const { rail, gap, setProps } = mountLong({ items: withDays(compacted.items, (created) => Math.floor(created / 10_000)), marks: { version: 1, marks: { m_3: "red", m_5: "blue" } }, hasMarks: true })
  expect(extras(gap(0))).toEqual(["data-days", "data-compactions", "data-marks"])
  expect(gap(0).getAttribute("data-compactions")).toBe("")
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · s2000-12000 · 2 marked · 1 compaction")
  expect(extras(gap(1))).toEqual(["data-days"])
  expect(rail.querySelector(".wp-compaction")).toBeNull()
  // In a session of a single day the dates say nothing: only what else it hides.
  setProps({ items: compacted.items, marks: none })
  expect(extras(gap(0))).toEqual(["data-compactions"])
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12 · 1 compaction")
})

test("in a session of a single day a gap is what it always was", () => {
  const { rail, gap } = mountLong()
  expect(gap(0).getAttribute("aria-label")).toBe("Show messages 2 to 12")
  expect(gap(0).getAttribute("title")).toBe("Show messages 2 to 12")
  for (const button of rail.querySelectorAll<HTMLButtonElement>("button.wp-gap")) {
    expect(extras(button)).toEqual([])
    expect(button.getAttribute("style") ?? "").toBe("")
    expect(button.getAttribute("aria-label")).not.toContain("·")
  }
  expect(rail.querySelector(".wp-day")).toBeNull()
})

test("a gap's label never has an empty part", () => {
  const marks: Marks = { version: 1, marks: { m_3: "red" } }
  const whole = (label: string | null) => {
    expect(label).not.toContain("·  ·")
    expect(label).not.toMatch(/·\s*$/)
    return label
  }
  // No date to write.
  const dateless = mountLong({ items: longDays, span: () => "" })
  expect(whole(dateless.gap(0).getAttribute("aria-label"))).toBe("Show messages 2 to 12")
  dateless.setProps("marks", marks)
  expect(whole(dateless.gap(0).getAttribute("aria-label"))).toBe("Show messages 2 to 12 · 1 marked")
  expect(whole(dateless.gap(0).getAttribute("title"))).toBe("Show messages 2 to 12 · 1 marked")
  dispose?.()
  document.body.replaceChildren()
  // No words for the count, or only white space for the dates.
  const wordless = mountLong({ items: longDays, marks, plural: () => "", span: () => " " })
  expect(whole(wordless.gap(0).getAttribute("aria-label"))).toBe("Show messages 2 to 12")
  wordless.setProps({ span: () => "s" })
  expect(whole(wordless.gap(0).getAttribute("aria-label"))).toBe("Show messages 2 to 12 · s")
})

test("only a known colour of a hidden mark reaches the gap", () => {
  // The marks are whatever is stored: nothing but the five colour names may go into markup or a style.
  const stored = (marks: Record<string, string>) => ({ version: 1, marks }) as Marks
  const hostile = 'red"; background: url(x)'
  const { gap, setProps } = mountLong({ marks: stored({ m_3: hostile, m_5: "blue", m_6: "constructor" }), hasMarks: true })
  expect(gap(0).getAttribute("data-marks")).toBe("blue")
  expect(dots(gap(0))).toEqual(["var(--wp-blue)", "var(--wp-blue)", "var(--wp-blue)"])
  expect(gap(0).getAttribute("style")).not.toContain("url")
  setProps("marks", stored({ m_3: hostile, m_4: "pink" }))
  expect(gap(0).hasAttribute("data-marks")).toBe(false)
  expect(dots(gap(0))).toEqual(["", "", ""])
  expect(gap(0).getAttribute("style") ?? "").toBe("")
  expect(gap(0).textContent).toBe("…")
})

test("the stylesheet draws a day line in the space between two squares, so no number moves", () => {
  const day = /\.wp-day\s*\{([^}]*)\}/.exec(css)![1]!
  expect(day).toMatch(/flex\s*:\s*none/)
  expect(day).toMatch(/width\s*:\s*var\(--wp-square\)/)
  expect(day).toMatch(/height\s*:\s*4px/)
  // As much as the list leaves between two rows: with both margins the line takes no room at all.
  expect(day).toMatch(/margin-block\s*:\s*-4px/)
  expect(css).toMatch(/\.wp-list\s*\{[^}]*gap\s*:\s*4px/)
  expect(css).toMatch(/\.wp-day::before\s*\{[^}]*content\s*:\s*""[^}]*border-top\s*:\s*1px dotted var\(--v2-text-text-muted, #8a8a8a\)/)
})

test("the stylesheet marks a gap with what it hides, without changing its size", () => {
  expect(css).toMatch(/\.wp-gap\s*\{[^}]*position\s*:\s*relative/)
  const days = /\.wp-gap\[data-days\]::before\s*\{([^}]*)\}/.exec(css)![1]!
  expect(days).toMatch(/content\s*:\s*""/)
  expect(days).toMatch(/position\s*:\s*absolute/)
  expect(days).toMatch(/top\s*:\s*2px/)
  expect(days).toMatch(/left\s*:\s*5px/)
  expect(days).toMatch(/right\s*:\s*5px/)
  expect(days).toMatch(/1px dotted var\(--v2-text-text-muted, #8a8a8a\)/)
  const compactions = /\.wp-gap\[data-compactions\]::after\s*\{([^}]*)\}/.exec(css)![1]!
  expect(compactions).toMatch(/content\s*:\s*""/)
  expect(compactions).toMatch(/position\s*:\s*absolute/)
  expect(compactions).toMatch(/bottom\s*:\s*2px/)
  expect(compactions).toMatch(/left\s*:\s*6px/)
  expect(compactions).toMatch(/right\s*:\s*6px/)
  expect(compactions).toMatch(/2px solid var\(--v2-border-border-strong, rgba\(128, 128, 128, 0\.7\)\)/)
})

test("the stylesheet paints the hidden marks as three dots in place of the gap's text", () => {
  const marks = /\.wp-gap\[data-marks\]\s*\{([^}]*)\}/.exec(css)![1]!
  expect(marks).toMatch(/(^|[\s;])color\s*:\s*transparent/)
  for (const dot of [1, 2, 3]) expect(marks).toContain(`var(--wp-dot-${dot})`)
  expect(marks).toMatch(/background-size\s*:\s*3px 3px/)
  expect(marks).toMatch(/background-repeat\s*:\s*no-repeat/)
  expect(marks).toMatch(/background-position\s*:\s*calc\(50% - 5px\) 50%,\s*50% 50%,\s*calc\(50% \+ 5px\) 50%/)
  // Hovering changes the colour behind the dots and nothing else: the shorthand would take them away,
  // and the text must stay out of sight, so the dots' rule comes after the hover's.
  const hover = /\.wp-gap:hover\s*\{([^}]*)\}/.exec(css)![1]!
  expect(hover).toMatch(/background-color\s*:/)
  expect(hover).not.toMatch(/background\s*:/)
  expect(css.indexOf(".wp-gap[data-marks] {")).toBeGreaterThan(css.indexOf(".wp-gap:hover {"))
  // The colours are declared for the whole page, so they reach a gap as they reach a square.
  const root = /:root\s*\{([^}]*)\}/.exec(css)![1]!
  for (const color of ["red", "orange", "green", "blue", "purple"]) expect(root).toMatch(new RegExp(`--wp-${color}\\s*:`))
})

test("a low window shows fewer slots, never fewer than five", () => {
  const { shown, setProps } = mountLong({ box: { top: 116, height: 240, right: 28, left: 28, roomLeft: 248, roomRight: 248 } })
  expect(shown()).toBe("1 … 14 15 16 … 30")
  setProps("box", { top: 116, height: 90, right: 28, left: 28, roomLeft: 248, roomRight: 248 })
  expect(shown()).toBe("1 … 15 … 30")
})

test("only one square is in the tab order, and the arrows move between squares", () => {
  const { rail, square } = mount()
  expect([...rail.querySelectorAll("button.wp-waypoint")].map((button) => button.getAttribute("tabindex"))).toEqual(["-1", "0", "-1", "-1"])
  square(2).focus()
  key(square(2), "ArrowDown")
  expect(document.activeElement).toBe(square(3))
  key(square(3), "ArrowUp")
  key(square(2), "ArrowUp")
  expect(document.activeElement).toBe(square(1))
  key(square(1), "End")
  expect(document.activeElement).toBe(square(4))
  key(square(4), "Home")
  expect(document.activeElement).toBe(square(1))
})

test("the box and the layout options reach the element", () => {
  const { rail, setProps } = mount()
  expect(rail.style.getPropertyValue("--wp-top")).toBe("116px")
  expect(rail.style.getPropertyValue("--wp-height")).toBe("531px")
  expect(rail.style.getPropertyValue("--wp-right")).toBe("28px")
  expect(rail.style.getPropertyValue("--wp-left")).toBe("28px")
  expect(rail.dataset.side).toBe("left")
  expect(rail.hasAttribute("data-compact")).toBe(false)
  setProps({ compact: true, side: "right" })
  expect(rail.hasAttribute("data-compact")).toBe(true)
  expect(rail.dataset.side).toBe("right")
})

test("the cards are kept as narrow as the free margin, so they do not cover the conversation when it can be avoided", () => {
  const { rail, setProps } = mount({ box: { top: 116, height: 531, right: 16, left: 16, roomLeft: 400, roomRight: 30 } })
  // 400 px of margin, less the strip (8 + 24), the space to the card (8) and a little air before the text (12).
  expect(rail.style.getPropertyValue("--wp-card")).toBe("348px")
  setProps("side", "right")
  // No margin to speak of: a card that narrow would be unreadable, so it takes its least width and covers some text.
  expect(rail.style.getPropertyValue("--wp-card")).toBe("220px")
  expect(css).toMatch(/\.wp-preview\s*\{[^}]*max-width\s*:\s*min\(320px, 60vw, var\(--wp-card\)\)/)
})

test("nothing in the rail carries the attributes the app counts as timeline rows", () => {
  const { rail, square } = mount({ canGoBack: true, hasMarks: true })
  contextMenu(square(1))
  expect(rail.querySelector("[data-message-id],[data-timeline-row]")).toBeNull()
  expect(rail.matches("[data-message-id],[data-timeline-row]")).toBe(false)
})

test("the stylesheet centres the strip on the left and lets clicks through around it", () => {
  const rail = /\.wp-rail\s*\{([^}]*)\}/.exec(css)![1]!
  expect(rail).toMatch(/left\s*:\s*calc\(var\(--wp-left\) - var\(--wp-edge\)\)/)
  expect(rail).toMatch(/height\s*:\s*var\(--wp-height\)/)
  // Plain centring first, for an engine that does not know "safe".
  expect(rail).toMatch(/justify-content\s*:\s*center;\s*justify-content\s*:\s*safe center/)
  expect(rail).toMatch(/pointer-events\s*:\s*none/)
  expect(rail).toMatch(/--wp-square\s*:\s*22px/)
  expect(css).toMatch(/\.wp-block\s*\{[^}]*pointer-events\s*:\s*auto/)
  expect(css).toMatch(/\.wp-menu\s*\{[^}]*pointer-events\s*:\s*auto/)
  expect(css).toMatch(/\.wp-rail\[data-compact\]\s*\{[^}]*--wp-square\s*:\s*18px/)
  // Compact, the strip is 20 px wide and 2 px from the edge: inside the 24 px the app leaves before the text.
  expect(css).toMatch(/\.wp-rail\[data-compact\]\s*\{[^}]*width\s*:\s*20px[^}]*--wp-edge\s*:\s*6px/)
})

test("the number on every mark colour is readable: at least 4.5 to 1 against its fill", () => {
  const value = (name: string) => new RegExp(`--wp-${name}\\s*:\\s*(#[0-9a-f]{3,6})\\s*;`, "i").exec(css)?.[1] ?? ""
  const channels = (hex: string) => {
    const full = hex.length === 4 ? [...hex.slice(1)].map((digit) => digit + digit).join("") : hex.slice(1)
    return [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  }
  const luminance = (hex: string) => {
    const [r, g, b] = channels(hex)
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const contrast = (one: string, other: string) => {
    const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a)
    return (light! + 0.05) / (dark! + 0.05)
  }
  for (const color of ["red", "orange", "green", "blue", "purple"]) {
    expect(value(color), color).toMatch(/^#/)
    expect(value(`on-${color}`), color).toMatch(/^#/)
    expect(contrast(value(color), value(`on-${color}`)), color).toBeGreaterThanOrEqual(4.5)
    expect(css).toMatch(new RegExp(`\\.wp-square\\[data-mark="${color}"\\]\\s*\\{[^}]*--wp-mark-ink\\s*:\\s*var\\(--wp-on-${color}\\)`))
  }
})

test("the back and filter squares hang outside the block, so the numbers do not move when they come and go", () => {
  expect(css).toMatch(/\.wp-block\s*\{[^}]*position\s*:\s*relative/)
  expect(css).toMatch(/\.wp-back\s*\{[^}]*position\s*:\s*absolute[^}]*bottom\s*:\s*calc\(100% \+ 4px\)/)
  expect(css).toMatch(/\.wp-filter\s*\{[^}]*position\s*:\s*absolute[^}]*top\s*:\s*calc\(100% \+ 4px\)/)
  // The space between them and the list still belongs to the strip: crossing it is not leaving.
  // 4 px of space and the 1 px border the offset is measured inside of, and as wide as the block.
  expect(css).toMatch(/\.wp-back::after,\s*\.wp-filter::after\s*\{[^}]*left\s*:\s*-2px[^}]*right\s*:\s*-2px[^}]*height\s*:\s*5px/)
  expect(css).toMatch(/\.wp-back::after\s*\{[^}]*top\s*:\s*100%/)
  expect(css).toMatch(/\.wp-filter::after\s*\{[^}]*bottom\s*:\s*100%/)
})

test("a marked square is filled with its colour, and keeps a ring when it is the one being read", () => {
  expect(css).toMatch(/\.wp-square\[data-mark\]\s*\{[^}]*background\s*:\s*var\(--wp-mark-color\)[^}]*color\s*:\s*var\(--wp-mark-ink\)/)
  expect(css).toMatch(/\.wp-square\[data-mark\]\[aria-current="true"\]\s*\{[^}]*box-shadow/)
  expect(css).not.toMatch(/inset\s+-?4px/)
  // The fill has to come after the rule that inverts the square being read, or that one wins.
  expect(css.indexOf(".wp-square[data-mark] {")).toBeGreaterThan(css.indexOf('.wp-square[aria-current="true"] {'))
})

test("the stylesheet respects reduced motion, stays under the app's dialogs and mirrors for right-to-left", () => {
  expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\{[^}]*animation\s*:\s*none/)
  expect(css).toMatch(/\.wp-rail\s*\{[^}]*z-index\s*:\s*40/)
  expect(css).toMatch(/\.wp-rail\[data-side="?right"?\]\s*\{[^}]*left\s*:\s*auto[^}]*right\s*:\s*calc\(var\(--wp-right\) - var\(--wp-edge\)\)/)
  for (const color of ["red", "orange", "green", "blue", "purple"]) expect(css).toContain(`--wp-${color}:`)
})

test("the preview and the menu of a square low in the strip open upwards", () => {
  const { rail, square } = mount()
  rail.getBoundingClientRect = () => ({ top: 100, bottom: 600, height: 500, left: 0, right: 28, width: 28, x: 0, y: 100, toJSON: () => ({}) })
  square(1).getBoundingClientRect = () => ({ top: 130, bottom: 156, height: 26, left: 0, right: 26, width: 26, x: 0, y: 130, toJSON: () => ({}) })
  square(4).getBoundingClientRect = () => ({ top: 520, bottom: 546, height: 26, left: 0, right: 26, width: 26, x: 0, y: 520, toJSON: () => ({}) })
  hover(square(1))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  const high = rail.querySelector<HTMLElement>(".wp-preview")!
  expect(high.hasAttribute("data-up")).toBe(false)
  expect(high.style.getPropertyValue("--wp-anchor")).toBe("30px")
  leave(square(1))
  hover(square(4))
  vi.advanceTimersByTime(PREVIEW_DELAY)
  const low = rail.querySelector<HTMLElement>(".wp-preview")!
  expect(low.hasAttribute("data-up")).toBe(true)
  expect(low.style.getPropertyValue("--wp-anchor")).toBe("54px")
  leave(square(4))
  contextMenu(square(4))
  expect(rail.querySelector<HTMLElement>(".wp-menu")!.hasAttribute("data-up")).toBe(true)
  expect(css).toMatch(/\.wp-preview\[data-up\]\s*,\s*\.wp-menu\[data-up\]\s*\{[^}]*top\s*:\s*auto[^}]*bottom\s*:\s*var\(--wp-anchor\)/)
})
