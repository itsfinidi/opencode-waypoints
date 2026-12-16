// @vitest-environment jsdom
import { Command, SettingsPage, Slot, Style } from "@opencode/plugin/gui"
import { createRoot } from "solid-js"
import { createStore } from "solid-js/store"
import { render } from "solid-js/web"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import definition from "../src/gui"
import { forgetAnchors, resetHealth } from "../src/host/jump"
import { fakeContext } from "./fixtures/ctx"
import { assistant, fakeSession, user } from "./fixtures/server"
import { makeTimeline, turns as rows } from "./fixtures/timeline"

// Counts how often the day rows are worked out. The real function still does the work.
const days = vi.hoisted(() => ({ calls: 0 }))
vi.mock("../src/model/days", async (original) => {
  const real = await original<typeof import("../src/model/days")>()
  const withDays: typeof real.withDays = (items, dayOf) => {
    days.calls++
    return real.withDays(items, dayOf)
  }
  return { ...real, withDays }
})

const PATH = "/server/c2lkZWNhcg/session/ses_1"
const id = (number: number) => `msg_${String(number).padStart(3, "0")}`
/** One prompt at each of `times`, each with its reply. */
const transcriptAt = (times: readonly number[]) => times.flatMap((created, index) => [user(id(index + 1), created, `prompt ${index + 1}`), assistant(`msg_a${index}`, created + 1)])
const transcript = (count: number) => transcriptAt(Array.from({ length: count }, (_, index) => 1000 + index * 10))
/** A time from local fields, so a day changes at the same place in any time zone. */
const at = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month, day, hour, minute).getTime()
/** The rows of the strip in order: the number of a square, "day" for a day line. */
const listOf = (rail: HTMLElement) => [...rail.querySelectorAll(".wp-list > *")].map((element) => (element.classList.contains("wp-day") ? "day" : element.textContent))

let cleanups: (() => void)[] = []
async function open(options: { prompts?: number; times?: readonly number[]; active?: boolean; followsLinks?: boolean; scrollTop?: number; marksReady?: boolean; direction?: "ltr" | "rtl"; columnWidth?: number } = {}) {
  const count = options.times?.length ?? options.prompts ?? 12
  const ids = Array.from({ length: count }, (_, index) => id(index + 1))
  const fixture = makeTimeline({ rows: rows(ids), scrollTop: options.scrollTop ?? 0, ...(options.columnWidth === undefined ? {} : { columnWidth: options.columnWidth }) })
  const fake = fakeSession("ses_1", options.times ? transcriptAt(options.times) : transcript(count))
  const env = fakeContext({ session: fake.session, path: PATH, marksReady: options.marksReady })
  if (options.direction) (env.ctx.locale as { direction(): string }).direction = () => options.direction!
  const clicks: string[] = []
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a")
    if (!link) return
    event.preventDefault()
    const href = link.getAttribute("href") ?? ""
    clicks.push(href)
    const target = href.match(/#message-(msg_\d+)$/)?.[1]
    if (target && options.followsLinks !== false) fixture.scrollTop = ids.indexOf(target) * 155
  }
  document.addEventListener("click", onClick)
  cleanups.push(() => document.removeEventListener("click", onClick))

  createRoot((dispose) => {
    cleanups.push(dispose)
    ;(definition as any).setup(env.ctx)
  })
  const slot = env.of(Slot)[0]
  const [input, setInput] = createStore({ session: fake.session, screen: {}, active: options.active ?? true, compact: false })
  const actions = fixture.title.querySelector(".session-header-actions")!
  actions.replaceChildren()
  const disposeSlot = render(() => slot.render(input), actions)
  cleanups.push(disposeSlot)
  await vi.advanceTimersByTimeAsync(50)
  const rail = () => document.querySelector<HTMLElement>(".wp-rail")
  const drawn = (number: number) => [...document.querySelectorAll<HTMLButtonElement>("button.wp-waypoint")].find((button) => button.textContent === String(number))
  /** The square of a message. When the strip hides it, presses the gap over it until it shows, as a user would. */
  const square = (number: number) => {
    for (let presses = 0; presses < 20 && !drawn(number); presses++)
      [...document.querySelectorAll<HTMLButtonElement>("button.wp-gap")].find((gap) => Number(gap.dataset.from) <= number && number <= Number(gap.dataset.to))?.click()
    return drawn(number)!
  }
  const numbers = () => {
    const dynamic = env.of(Style).find((item) => typeof item === "function")
    return dynamic()
  }
  return { fixture, fake, env, slot, input, setInput, disposeSlot, clicks, rail, square, numbers }
}

beforeEach(() => {
  vi.useFakeTimers()
  resetHealth()
  forgetAnchors()
})
afterEach(() => {
  cleanups.toReversed().forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
  vi.useRealTimers()
})

test("registers one header slot, two styles, three commands and one settings section", async () => {
  const { env } = await open()
  expect(env.of(Slot).map((slot) => slot.at)).toEqual(["session.header"])
  expect(env.of(Style)).toHaveLength(2)
  expect(env.of(Style).filter((item) => typeof item === "string")[0]).toContain(".wp-rail")
  expect(env.of(Command).map((command) => command().id).sort()).toEqual(["back", "diagnose", "toggle"])
  expect(env.of(Command).every((command) => !("bind" in command()))).toBe(true)
  expect(env.of(SettingsPage).map((page) => [page.id, page.page, page.title])).toEqual([["waypoints", "general", "Waypoints"]])
})

test("shows a numbered square per message of the session", async () => {
  const { rail, square } = await open()
  expect(rail()).not.toBeNull()
  expect([...rail()!.querySelectorAll(".wp-list > *")].map((element) => element.textContent).join(" ")).toBe("1 2 3 4 5 6 7 … 12")
  expect(square(1).getAttribute("aria-label")).toBe("Message 1: prompt 1")
  expect(rail()!.style.getPropertyValue("--wp-top")).toBe("116px")
})

test("the strip goes on the left of the conversation, at full size while there is room there", async () => {
  const { rail } = await open()
  expect(rail()!.dataset.side).toBe("left")
  expect(rail()!.style.getPropertyValue("--wp-left")).toBe("16px")
  expect(rail()!.hasAttribute("data-compact")).toBe(false)
})

test("in a right-to-left interface the strip goes on the right", async () => {
  const { rail } = await open({ direction: "rtl" })
  expect(rail()!.dataset.side).toBe("right")
  expect(rail()!.style.getPropertyValue("--wp-right")).toBe("16px")
})

test("the strip goes compact when the text leaves less than 40 px on its side", async () => {
  // The pane is 1264 px wide: a column of 1184 leaves exactly 40 on each side, one of 1186 leaves 39.
  expect((await open({ columnWidth: 1184 })).rail()!.hasAttribute("data-compact")).toBe(false)
  cleanups.toReversed().forEach((cleanup) => cleanup())
  cleanups = []
  document.body.replaceChildren()
  expect((await open({ columnWidth: 1186 })).rail()!.hasAttribute("data-compact")).toBe(true)
})

test("the square of the message being read is the active one", async () => {
  const { square, fixture } = await open({ scrollTop: 4 * 155 })
  expect(square(5).getAttribute("aria-current")).toBe("true")
  fixture.scrollTop = 7 * 155
  fixture.viewport.dispatchEvent(new Event("scroll"))
  await vi.advanceTimersByTimeAsync(50)
  expect(square(8).getAttribute("aria-current")).toBe("true")
  fixture.scrollTop = fixture.viewport.scrollHeight
  fixture.viewport.dispatchEvent(new Event("scroll"))
  await vi.advanceTimersByTimeAsync(50)
  expect(square(12).getAttribute("aria-current")).toBe("true")
})

test("renders nothing for an inactive timeline", async () => {
  const { rail, setInput } = await open({ active: false })
  expect(rail()).toBeNull()
  setInput("active", true)
  await vi.advanceTimersByTimeAsync(1100)
  expect(rail()).not.toBeNull()
})

test("renders nothing in a narrow window", async () => {
  const { rail, env } = await open()
  env.setNarrow(true)
  expect(rail()).toBeNull()
})

test("renders nothing with fewer than two waypoints, but still numbers the message", async () => {
  const { rail, numbers } = await open({ prompts: 1 })
  expect(rail()).toBeNull()
  expect(numbers()).toContain(`[id="message-${id(1)}"]::before{content:"1"}`)
})

test("the strip setting hides the strip and keeps the numbers", async () => {
  const { rail, env, numbers } = await open()
  env.prefs.update((draft) => void (draft.rail = false))
  expect(rail()).toBeNull()
  expect(numbers()).toContain(`[id="message-${id(2)}"]::before{content:"2"}`)
})

test("turning numbers off withdraws the numbers style", async () => {
  const { env, numbers, rail } = await open()
  expect(numbers()).toContain(`[id="message-${id(12)}"]::before{content:"12"}`)
  env.prefs.update((draft) => void (draft.numbers = false))
  expect(numbers()).toBeUndefined()
  expect(rail()).not.toBeNull()
})

test("the settings section has a switch for the strip and one for the numbers", async () => {
  const { env } = await open()
  const page = env.of(SettingsPage)[0]
  const host = document.createElement("div")
  cleanups.push(render(() => page.render({}), host))
  const switches = [...host.querySelectorAll<HTMLInputElement>("input")]
  expect(switches.map((item) => item.getAttribute("aria-label"))).toEqual(["Show the message strip", "Show the number on each message"])
  switches[1]!.checked = false
  switches[1]!.dispatchEvent(new Event("change", { bubbles: true }))
  expect(env.prefs.value.numbers).toBe(false)
  expect(page.entries.map((entry: { id: string }) => entry.id)).toEqual(["rail", "numbers"])
})

test("clicking a square asks the app to go to that message and offers the way back", async () => {
  const { square, clicks, rail, fixture } = await open({ prompts: 30, scrollTop: 9 * 155 + 40 })
  expect(rail()!.querySelector(".wp-back")).toBeNull()
  square(3).click()
  await vi.advanceTimersByTimeAsync(500)
  expect(clicks).toEqual([`${PATH}#message-${id(3)}`])
  expect(fixture.scrollTop).toBe(2 * 155)
  const back = rail()!.querySelector<HTMLButtonElement>(".wp-back")!
  back.click()
  await vi.advanceTimersByTimeAsync(500)
  expect(fixture.scrollTop).toBe(9 * 155 + 40)
  expect(rail()!.querySelector(".wp-back")).toBeNull()
})

test("the back command returns too, and is disabled with nowhere to go", async () => {
  const { square, env, fixture } = await open({ prompts: 30, scrollTop: 9 * 155 + 40 })
  const command = () => env.of(Command).map((item) => item()).find((item) => item.id === "back")
  expect(command().enabled).toBe(false)
  square(3).click()
  await vi.advanceTimersByTimeAsync(500)
  expect(command().enabled).toBe(true)
  command().run()
  await vi.advanceTimersByTimeAsync(500)
  expect(fixture.scrollTop).toBe(9 * 155 + 40)
})

test("a jump that fails says so and leaves no way back", async () => {
  const { square, env, rail, fixture } = await open({ followsLinks: false, scrollTop: 9 * 155 })
  env.run.mockReturnValue(false)
  // The virtual list does not have the row, and nothing the plugin asks for brings it.
  fixture.row(id(3))!.closest("[data-timeline-key]")!.remove()
  square(3).click()
  await vi.advanceTimersByTimeAsync(4000)
  expect(env.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Couldn't go to message 3.", variant: "error" }))
  expect(rail()!.querySelector(".wp-back")).toBeNull()
  expect(square(3).classList.contains("wp-seeking")).toBe(false)
})

test("a second click on the square being looked for cancels the jump", async () => {
  const { square, env, rail, fixture } = await open({ followsLinks: false, scrollTop: 9 * 155 })
  fixture.row(id(3))!.closest("[data-timeline-key]")!.remove()
  square(3).click()
  await vi.advanceTimersByTimeAsync(300)
  expect(square(3).classList.contains("wp-seeking")).toBe(true)
  square(3).click()
  await vi.advanceTimersByTimeAsync(4000)
  expect(square(3).classList.contains("wp-seeking")).toBe(false)
  expect(env.toast).not.toHaveBeenCalled()
  expect(rail()!.querySelector(".wp-back")).toBeNull()
})

test("marking a square stores the mark for the session and shows it on the strip and the message", async () => {
  const { square, env, rail, numbers } = await open()
  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  expect(env.marksOf("sidecar\nses_1").value).toEqual({ version: 1, marks: { [id(2)]: "green" } })
  expect(square(2).dataset.mark).toBe("green")
  expect(numbers()).toContain(`[id="message-${id(2)}"]::before{content:"2";--wp-mark:var(--wp-green)`)
  const filter = rail()!.querySelector<HTMLButtonElement>(".wp-filter")!
  filter.click()
  expect([...document.querySelectorAll("button.wp-waypoint")].map((button) => button.textContent)).toEqual(["2"])
})

test("with only the marked messages showing, the strip stays around the message being read", async () => {
  const { square, rail, fixture } = await open({ prompts: 40 })
  for (let number = 2; number <= 40; number += 2) {
    square(number).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
    rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  }
  rail()!.querySelector<HTMLButtonElement>(".wp-filter")!.click()
  // Message 21 is not marked. The window goes around 20, the last marked one before it.
  fixture.scrollTop = 20 * 155
  fixture.viewport.dispatchEvent(new Event("scroll"))
  await vi.advanceTimersByTimeAsync(50)
  expect([...rail()!.querySelectorAll(".wp-list > *")].map((element) => element.textContent).join(" ")).toBe("2 … 16 18 20 22 24 … 40")
})

test("a line shows where a new day starts, with its date", async () => {
  const { rail } = await open({ times: [at(2026, 11, 15, 23, 40), at(2026, 11, 15, 23, 50), at(2026, 11, 16, 0, 10)] })
  expect(listOf(rail()!)).toEqual(["1", "2", "day", "3"])
  expect(rail()!.querySelector(".wp-day")!.getAttribute("title")).toContain("Dec 16")
})

test("with only the marked messages showing, the day line goes between the two it separates", async () => {
  const { square, rail } = await open({ times: [at(2026, 11, 15, 23, 40), at(2026, 11, 15, 23, 50), at(2026, 11, 16, 0, 10)] })
  for (const number of [1, 3]) {
    square(number).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
    rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  }
  rail()!.querySelector<HTMLButtonElement>(".wp-filter")!.click()
  expect(listOf(rail()!)).toEqual(["1", "day", "3"])
})

test("a session that fits in one day has no day line", async () => {
  const { rail } = await open({ times: [at(2026, 11, 16, 0, 10), at(2026, 11, 16, 12, 0), at(2026, 11, 16, 23, 50)] })
  expect(listOf(rail()!)).toEqual(["1", "2", "3"])
})

test("the preview of a message of another year says the year", async () => {
  const { square } = await open({ times: [at(2001, 5, 10, 9, 5), at(2001, 5, 10, 9, 6)] })
  square(1).dispatchEvent(new FocusEvent("focus"))
  const head = document.querySelector(".wp-preview-head")!.textContent
  expect(head).toContain("#1")
  expect(head).toContain("Jun 10")
  expect(head).toContain("2001")
})

test("the day rows are worked out again only when the list, the marks or the filter change", async () => {
  // Twelve messages over two days, enough of them for the conversation to scroll.
  const times = Array.from({ length: 12 }, (_, index) => at(2026, 11, index < 6 ? 15 : 16, 10, index))
  const { square, rail, fixture, fake } = await open({ times })
  expect(rail()!.querySelectorAll(".wp-day")).toHaveLength(1)

  // Every scrolled frame measures the strip's place again and may change the message being read.
  let before = days.calls
  for (const top of [100, 200, 300, 400, 500]) {
    fixture.scrollTop = top
    fixture.viewport.dispatchEvent(new Event("scroll"))
    await vi.advanceTimersByTimeAsync(50)
  }
  expect(fixture.scrollTop).toBe(500)
  expect(days.calls).toBe(before)

  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  expect(days.calls).toBeGreaterThan(before)

  before = days.calls
  rail()!.querySelector<HTMLButtonElement>(".wp-filter")!.click()
  expect(days.calls).toBeGreaterThan(before)

  before = days.calls
  fake.setLive([...transcriptAt(times), user(id(13), at(2026, 11, 17, 10), "prompt 13")])
  await vi.advanceTimersByTimeAsync(50)
  expect(days.calls).toBeGreaterThan(before)
})

test("removing the last mark brings every square back", async () => {
  const { square, rail } = await open()
  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  rail()!.querySelector<HTMLButtonElement>(".wp-filter")!.click()
  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>(".wp-remove")!.click()
  expect([...rail()!.querySelectorAll(".wp-list > *")].map((element) => element.textContent).join(" ")).toBe("1 2 3 4 5 6 7 … 12")
  expect(rail()!.querySelector(".wp-filter")).toBeNull()
})

test("marks of messages that no longer exist are dropped, marks of hidden ones are kept", async () => {
  const { env, fake } = await open()
  const store = env.marksOf("sidecar\nses_1")
  store.set({ version: 1, marks: { [id(11)]: "red", msg_gone: "blue" } })
  await vi.advanceTimersByTimeAsync(50)
  expect(store.value.marks).toEqual({ [id(11)]: "red" })
  fake.setInfo({ id: "ses_1", revert: { messageID: id(10) } })
  await vi.advanceTimersByTimeAsync(50)
  expect(store.value.marks).toEqual({ [id(11)]: "red" })
})

test("the toggle command shows and hides the strip", async () => {
  const { env, rail } = await open()
  const toggle = env.of(Command).map((item) => item()).find((item) => item.id === "toggle")
  toggle.run()
  expect(rail()).toBeNull()
  toggle.run()
  expect(rail()).not.toBeNull()
})

test("the diagnostics command reports which hooks were found", async () => {
  const { env } = await open()
  env.of(Command).map((item) => item()).find((item) => item.id === "diagnose").run()
  expect(env.alert).toHaveBeenCalledTimes(1)
  const { title, description } = env.alert.mock.calls[0]![0]
  expect(title).toBe("Waypoints: diagnostics")
  expect(description).toContain("OpenCode 2.5.1")
  expect(description).toContain("timeline: ok")
  expect(description).toContain("jumpLink: untested")
})

test("a subagent session shows no strip and no numbers", async () => {
  const { rail, numbers, fake } = await open()
  fake.setInfo({ id: "ses_1", parentID: "ses_parent" })
  expect(rail()).toBeNull()
  expect(numbers()).not.toContain('[id="message-')
})

test("a missing timeline hides the strip instead of throwing", async () => {
  const { rail, fixture } = await open()
  fixture.root.remove()
  await vi.advanceTimersByTimeAsync(1100)
  expect(rail()).toBeNull()
})

test("a throw inside the app's data does not escape the slot or the stylesheet", async () => {
  const { rail, numbers, fake } = await open()
  fake.session.server.data.session.get = () => {
    throw new Error("changed in a release")
  }
  expect(() => fake.setLive([...transcript(12), user("msg_900", 9000)])).not.toThrow()
  expect(rail()).toBeNull()
  expect(() => numbers()).not.toThrow()
  expect(numbers()).toBeUndefined()
})

test("the cleanup removes the strip and every timer", async () => {
  const { rail, disposeSlot } = await open()
  expect(rail()).not.toBeNull()
  disposeSlot()
  cleanups.toReversed().forEach((cleanup) => cleanup())
  cleanups = []
  expect(rail()).toBeNull()
  expect(document.querySelector(".wp-rail, .wp-preview, .wp-menu")).toBeNull()
  expect(vi.getTimerCount()).toBe(0)
})

test("a mark made before the stored marks have loaded is not written over them", async () => {
  const { square, rail, env } = await open({ marksReady: false })
  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  await vi.advanceTimersByTimeAsync(50)
  expect((env.marksOf("sidecar\nses_1") as unknown as { writes: unknown[] }).writes).toEqual([])
})

test("marking changes only that mark in what is stored", async () => {
  const { square, rail, env } = await open()
  const store = env.marksOf("sidecar\nses_1")
  const set = vi.spyOn(store, "set")
  store.update((draft: { marks: Record<string, string> }) => void (draft.marks[id(5)] = "red"))
  square(2).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
  rail()!.querySelector<HTMLButtonElement>('[aria-label="Green"]')!.click()
  expect(store.value.marks).toEqual({ [id(5)]: "red", [id(2)]: "green" })
  expect(set).not.toHaveBeenCalled()
})

test("an app call that throws during a jump is not left as an unhandled rejection", async () => {
  const rejections: unknown[] = []
  const onRejection = (reason: unknown) => rejections.push(reason)
  process.on("unhandledRejection", onRejection)
  const { square, env, fixture } = await open({ followsLinks: false, scrollTop: 9 * 155 })
  env.run.mockReturnValue(false)
  env.toast.mockImplementation(() => {
    throw new Error("changed in a release")
  })
  fixture.row(id(3))!.closest("[data-timeline-key]")!.remove()
  square(3).click()
  await vi.advanceTimersByTimeAsync(4000)
  const seeking = square(3).classList.contains("wp-seeking")
  // Node reports an unhandled rejection a turn of the event loop later, which needs real timers.
  vi.useRealTimers()
  await new Promise((resolve) => setTimeout(resolve, 20))
  process.off("unhandledRejection", onRejection)
  expect(env.toast).toHaveBeenCalled()
  expect(rejections).toEqual([])
  expect(seeking).toBe(false)
})
