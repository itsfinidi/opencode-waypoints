"use strict"
// Dev-only: checks OpenCode Waypoints inside a real OpenCode Desktop window.
//
// The packaged app refuses a remote debugging port on purpose, so the check runs from
// here, a second plugin loaded next to Waypoints in a disposable profile. The window
// part acts on what Waypoints draws and reads the result; the main-process part writes
// the report and screenshots, and talks to the profile's own server. It does nothing
// unless WAYPOINTS_PROFILE points at a folder made by dev/profile.sh.
const { Plugin, Ipc } = require("@opencode/plugin/gui")
const { Schema } = require("effect")

const Report = Ipc.define({
  id: "waypoints-check.report",
  methods: {
    input: { output: Schema.String },
    write: { input: Schema.String },
    phase: { input: Schema.String },
    shot: { input: Schema.String },
    api: { input: Schema.String, output: Schema.String },
    resize: { input: Schema.String },
    hover: { input: Schema.String },
    delay: { input: Schema.String },
  },
})

function main(ctx) {
  const fs = require("node:fs")
  const path = require("node:path")
  const { execFile } = require("node:child_process")
  const folder = process.env.WAYPOINTS_PROFILE
  if (!folder || !fs.existsSync(path.join(folder, ".waypoints-test-profile"))) return
  fs.mkdirSync(path.join(folder, "shots"), { recursive: true })
  const file = (name) => path.join(folder, name)
  // The app can open more than one window, and this plugin runs in each. Only the first
  // window to ask does the work; a second one would repeat every step at the same time.
  let owner
  const asked = []
  ctx.provide(Report, {
    input: (_input, caller) => {
      asked.push(caller.window)
      owner ??= caller.window
      const windows = { owner, asked: [...new Set(asked)], open: ctx.windows.list().length, focused: ctx.windows.focused()?.id ?? null }
      if (caller.window !== owner) return JSON.stringify({ skip: true, windows })
      const input = JSON.parse(fs.readFileSync(file("check-input.json"), "utf8"))
      return JSON.stringify({ ...input, windows, phase: fs.existsSync(file("check-phase.json")) ? JSON.parse(fs.readFileSync(file("check-phase.json"), "utf8")) : null })
    },
    write: (json) => {
      fs.writeFileSync(file("check-progress.json"), json)
      if (JSON.parse(json).done) fs.writeFileSync(file("check-result.json"), json)
    },
    phase: (json) => fs.writeFileSync(file("check-phase.json"), json),
    // The picture is of the window that asked for it: the app may have more than one open.
    shot: async (name, caller) => {
      const window = ctx.windows.get(caller.window) ?? ctx.windows.list()[0]
      if (window) fs.writeFileSync(path.join(folder, "shots", `${name}.png`), (await window.webContents.capturePage()).toPNG())
    },
    api: (json) =>
      new Promise((resolve, reject) => {
        const { method, path: route, body } = JSON.parse(json)
        const args = ["api", method, route]
        if (body !== undefined) args.push("--data", JSON.stringify(body))
        execFile("opencode", args, { env: process.env, maxBuffer: 64 * 1024 * 1024 }, (error, stdout) => (error ? reject(error) : resolve(stdout)))
      }),
    resize: (json, caller) => {
      const { width, height } = JSON.parse(json)
      ;(ctx.windows.get(caller.window) ?? ctx.windows.list()[0])?.setSize(width, height)
    },
    // The pointer moves in the window itself: an event dispatched in the page does not make :hover apply.
    hover: (json, caller) => {
      const { x, y } = JSON.parse(json)
      ;(ctx.windows.get(caller.window) ?? ctx.windows.list()[0])?.webContents.sendInputEvent({ type: "mouseMove", x, y })
    },
    delay: async (ms) => {
      await fetch(`http://127.0.0.1:${process.env.WAYPOINTS_MOCK_PORT}/v1/delay`, { method: "POST", body: ms })
    },
  })
}

function setup(ctx) {
  const report = ctx.main(Report)
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const until = async (probe, ms = 8000, step = 50) => {
    const start = performance.now()
    for (;;) {
      let value
      try { value = probe() } catch {}
      if (value) return { value, ms: Math.round(performance.now() - start) }
      if (performance.now() - start > ms) return { value: undefined, ms: Math.round(performance.now() - start) }
      await wait(step)
    }
  }
  const errors = []
  const mine = (text) => /waypoints|wp-|opencode-waypoints/i.test(String(text))
  window.addEventListener("error", (event) => { if (mine(event.error?.stack ?? event.message)) errors.push(String(event.error?.stack ?? event.message).slice(0, 400)) })
  window.addEventListener("unhandledrejection", (event) => { if (mine(event.reason?.stack ?? event.reason)) errors.push(String(event.reason?.stack ?? event.reason).slice(0, 400)) })
  const consoleError = console.error
  console.error = (...args) => { if (args.some((arg) => mine(arg?.stack ?? arg))) errors.push(args.map((arg) => String(arg?.stack ?? arg)).join(" ").slice(0, 400)); return consoleError.apply(console, args) }

  // What the plugin asks the app's router for, to explain a jump that does not arrive.
  const links = []
  document.addEventListener("click", (event) => {
    const link = event.target?.closest?.("a[href]")
    if (link && link.getAttribute("href").includes("#message-")) links.push({ at: Math.round(performance.now()), anchor: link.getAttribute("href").split("#message-")[1].slice(-6), handled: event.defaultPrevented })
  }, true)
  const trace = (ids, number) => ({
    links: links.slice(-6),
    now: Math.round(performance.now()),
    scrollTop: Math.round(viewport()?.scrollTop ?? -1),
    rowMounted: !!document.getElementById(`message-${ids[number - 1]}`),
    rowTop: rowTop(ids[number - 1]),
    content: document.querySelector("[data-timeline-virtual-content]")?.style.visibility || "visible",
    seeking: document.querySelector(".wp-seeking")?.textContent ?? null,
    toast: /Couldn't go|No se pudo ir/.test(document.body.textContent),
    active: activeNumber(),
  })

  const api = async (method, path, body) => {
    const text = await report.api(JSON.stringify({ method, path, body }))
    return text.trim() ? JSON.parse(text).data ?? JSON.parse(text) : undefined
  }
  const idle = (sessionID) => api("post", `/api/experimental/session/${sessionID}/wait`)
  const viewport = () => document.querySelector('[data-slot="session-timeline-scroll"] .scroll-view__viewport')
  const titleHeight = () => document.querySelector("[data-session-title]")?.offsetHeight ?? 0
  const rail = () => document.querySelector(".wp-rail")
  // The strip cuts a long session: these are the squares it is drawing now.
  const squares = () => [...document.querySelectorAll("button.wp-waypoint")]
  const drawn = (number) => squares().find((button) => button.textContent === String(number))
  // The last message always shows, so its number is how many the strip knows about.
  const count = () => Number(squares().at(-1)?.textContent ?? 0)
  // A day line takes no room in the strip, so the checks that count what it draws leave it out.
  const shown = () => [...document.querySelectorAll(".wp-list > *")].map((element) => (element.matches(".wp-day") ? "┄" : element.matches('[role="separator"]') ? "═" : element.textContent)).join(" ")
  // The square of a message. When the strip hides it, presses the gap over it until it shows, as a user would.
  const square = (number) => {
    for (let presses = 0; presses < 60 && !drawn(number); presses++)
      [...document.querySelectorAll("button.wp-gap")].find((gap) => Number(gap.dataset.from) <= number && number <= Number(gap.dataset.to))?.click()
    return drawn(number)
  }
  // Marks a message through its menu: `dot` is the place of the colour in it.
  const mark = async (number, dot) => {
    square(number).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
    ;(await until(() => document.querySelector(".wp-menu"), 2000)).value?.querySelectorAll(".wp-dot")[dot]?.click()
    await wait(300)
  }
  const activeNumber = () => Number(document.querySelector('button.wp-waypoint[aria-current="true"]')?.textContent ?? 0)
  const rowTop = (id) => {
    const row = document.getElementById(`message-${id}`)
    return row && viewport() ? Math.round(row.getBoundingClientRect().top - viewport().getBoundingClientRect().top - titleHeight()) : null
  }
  const atTop = (id) => { const top = rowTop(id); return top !== null && Math.abs(top) <= 24 }
  const remaining = () => { const v = viewport(); return v ? Math.round(v.scrollHeight - v.scrollTop - v.clientHeight) : null }
  const badge = (id) => { const row = document.getElementById(`message-${id}`); return row ? getComputedStyle(row, "::before").content : null }
  const mountedBadges = () => [...document.querySelectorAll('[data-timeline-row="UserMessage"][id^="message-"]')].map((row) => [row.id.slice(8), getComputedStyle(row, "::before").content])

  async function open(id) {
    ctx.tabs.open({ server: ctx.servers.list()[0], id }, { focus: true })
    const opened = await until(() => (ctx.sessions.current()?.id === id ? true : undefined), 20000)
    await until(() => viewport()?.querySelector("[data-timeline-row]"), 20000)
    await wait(1200)
    return !!opened.value
  }
  async function users(session = ctx.sessions.current()) {
    const all = []
    let cursor, pages = 0
    do {
      const page = await session.server.client.message.list(cursor ? { sessionID: session.id, type: "user", limit: 200, cursor } : { sessionID: session.id, type: "user", limit: 200 })
      pages++
      all.push(...page.data)
      cursor = page.data.length ? page.cursor?.next ?? undefined : undefined
    } while (cursor && pages < 10)
    return all.reverse()
  }
  const settingsSwitch = async (page, pattern) => {
    ctx.layout.settings(page)
    await wait(1500)
    for (const element of document.querySelectorAll('[role="switch"], input[type="checkbox"]')) {
      let row = element
      for (let i = 0; i < 7 && row.parentElement; i++) { row = row.parentElement; if ((row.textContent ?? "").trim().length > 8) break }
      if (pattern.test(row.textContent ?? "")) return element
    }
    return undefined
  }
  const leaveSettings = async (id) => { await open(id) }

  const result = { started: new Date().toISOString(), steps: {}, looks: {}, failed: [], errors }
  const save = (done) => report.write(JSON.stringify({ ...result, done: !!done }))
  const step = async (name, fn) => {
    try {
      const outcome = await fn()
      result.steps[name] = outcome
      if (!outcome.ok) result.failed.push(name)
    } catch (error) {
      result.steps[name] = { ok: false, error: String(error?.stack ?? error).slice(0, 500) }
      result.failed.push(name)
    }
    await save(false)
  }

  // Not a check: one more picture of a state the steps leave, with what the page says about it.
  const look = async (name, fn) => {
    try {
      result.looks[name] = await fn()
    } catch (error) {
      result.looks[name] = { error: String(error?.stack ?? error).slice(0, 500) }
    }
    await save(false)
  }

  async function first(input) {
    let ids
    await step("R1 open the long session", async () => {
      await open(input.long)
      const loaded = await until(() => (count() >= 230 ? true : undefined), 15000)
      ids = (await users()).map((message) => message.id)
      const badges = mountedBadges()
      const expected = badges.map(([id]) => `"${ids.indexOf(id) + 1}"`)
      return { ok: count() === 230 && shown() === "1 … 224 225 226 227 228 229 230" && activeNumber() === 230 && badges.length > 0 && badges.every(([, content], index) => content === expected[index]), squares: count(), strip: shown(), shownMs: loaded.ms, active: activeNumber(), badges: badges.map(([, content]) => content), room: rail()?.hasAttribute("data-compact") ? "compact" : "normal" }
    })
    await report.shot("R1-open")

    await step("R2 click square 3", async () => {
      const samples = []
      const started = performance.now()
      const sampler = setInterval(() => samples.length < 60 && samples.push([Math.round(performance.now() - started), Math.round(viewport()?.scrollTop ?? -1), rowTop(ids[2]), viewport()?.scrollHeight ?? -1]), 100)
      square(3).click()
      const arrived = await until(() => (atTop(ids[2]) ? true : undefined), 10000)
      clearInterval(sampler)
      await wait(400)
      const outcome = { ok: !!arrived.value && activeNumber() === 3 && !!rail().querySelector(".wp-back") && badge(ids[2]) === '"3"', ms: arrived.ms, active: activeNumber(), back: !!rail().querySelector(".wp-back"), badge: badge(ids[2]), rowTop: rowTop(ids[2]) }
      return outcome.ok ? outcome : { ...outcome, samples, trace: trace(ids, 3) }
    })
    await report.shot("R2-jump-3")

    await step("R3 go back to the end", async () => {
      rail().querySelector(".wp-back").click()
      const back = await until(() => (remaining() !== null && remaining() < 12 ? true : undefined), 6000)
      await wait(400)
      return { ok: !!back.value && activeNumber() === 230 && !rail().querySelector(".wp-back"), remaining: remaining(), active: activeNumber() }
    })

    await step("R3b go back to the same reading height", async () => {
      square(220).click()
      await until(() => (atTop(ids[219]) ? true : undefined), 10000)
      await wait(400)
      viewport().scrollTop += 700
      await wait(600)
      const before = { top: Math.round(viewport().scrollTop), active: activeNumber() }
      square(3).click()
      await until(() => (atTop(ids[2]) ? true : undefined), 10000)
      await wait(400)
      rail().querySelector(".wp-back").click()
      await wait(1500)
      const after = { top: Math.round(viewport().scrollTop), active: activeNumber() }
      return { ok: Math.abs(after.top - before.top) <= 40 && after.active === before.active, before, after }
    })

    await step("R4 the same square twice", async () => {
      square(60).click()
      const one = await until(() => (atTop(ids[59]) ? true : undefined), 10000)
      await wait(400)
      viewport().scrollTop += 2500
      await wait(600)
      const moved = !atTop(ids[59])
      square(60).click()
      const two = await until(() => (atTop(ids[59]) ? true : undefined), 10000)
      await wait(400)
      square(61).click()
      const next = await until(() => (atTop(ids[60]) ? true : undefined), 10000)
      return { ok: !!one.value && moved && !!two.value && !!next.value, firstMs: one.ms, secondMs: two.ms, differentMs: next.ms }
    })

    await step("R4b preview on hover", async () => {
      square(60).dispatchEvent(new MouseEvent("pointerenter"))
      const card = await until(() => document.querySelector(".wp-preview"), 2000)
      const text = card.value?.textContent ?? ""
      await report.shot("R4b-preview")
      square(60).dispatchEvent(new MouseEvent("pointerleave"))
      await wait(100)
      return { ok: /#60/.test(text) && /message 60/.test(text) && /long reply/i.test(text) === true && !document.querySelector(".wp-preview"), text: text.slice(0, 160) }
    })

    await step("R4c the preview of a square low in the strip stays on screen", async () => {
      const strip = rail().getBoundingClientRect()
      const low = squares().filter((button) => { const box = button.getBoundingClientRect(); return box.bottom <= strip.bottom && box.top >= strip.top }).at(-1)
      low.dispatchEvent(new MouseEvent("pointerenter"))
      const card = await until(() => document.querySelector(".wp-preview"), 2000)
      const box = card.value?.getBoundingClientRect()
      await report.shot("R4c-preview-low")
      low.dispatchEvent(new MouseEvent("pointerleave"))
      await wait(100)
      const composer = document.querySelector('[data-component="composer"]')?.getBoundingClientRect()
      return { ok: !!box && box.top >= 0 && box.bottom <= window.innerHeight && (!composer || box.bottom <= composer.top + 8), square: low.textContent, top: Math.round(box?.top ?? -1), bottom: Math.round(box?.bottom ?? -1), composerTop: Math.round(composer?.top ?? -1), up: card.value?.hasAttribute("data-up") }
    })

    await step("R4d the strip is on the left, centred, and lets clicks through around it", async () => {
      const strip = rail().getBoundingClientRect()
      const block = rail().querySelector(".wp-block").getBoundingClientRect()
      const area = document.querySelector('[data-slot="session-timeline-visible"]').getBoundingClientRect()
      const text = document.querySelector("[data-timeline-row][data-message-id]").getBoundingClientRect()
      const offCentre = Math.round((block.top + block.bottom) / 2 - (strip.top + strip.bottom) / 2)
      const above = document.elementFromPoint(strip.left + strip.width / 2, strip.top + 4)
      const size = squares()[0].getBoundingClientRect()
      return {
        ok: rail().dataset.side === "left" && Math.abs(offCentre) <= 2 && block.left >= area.left && block.right <= text.left && strip.top >= area.top && strip.bottom <= area.bottom && !!above && !rail().contains(above) && Math.round(size.width) === (rail().hasAttribute("data-compact") ? 18 : 22),
        side: rail().dataset.side, offCentre, left: Math.round(block.left - area.left), toText: Math.round(text.left - block.right), blockHeight: Math.round(block.height), areaHeight: Math.round(strip.height), square: Math.round(size.width), aboveIsStrip: !!above && rail().contains(above),
      }
    })

    await step("R4e the wheel and the gaps move the window", async () => {
      const before = shown()
      const event = new WheelEvent("wheel", { deltaY: 120, bubbles: true, cancelable: true })
      rail().querySelector(".wp-block").dispatchEvent(event)
      await wait(100)
      const wheeled = shown()
      const gap = document.querySelector("button.wp-gap")
      const label = gap?.getAttribute("aria-label")
      gap?.click()
      await wait(100)
      const pressed = shown()
      await report.shot("R4e-window")
      return { ok: event.defaultPrevented && wheeled !== before && pressed !== wheeled && /\d+/.test(label ?? "") && document.querySelectorAll(".wp-list > :not(.wp-day)").length === 9, before, wheeled, pressed, label }
    })

    await step("R4f the arrows reach a message the strip was hiding", async () => {
      const last = squares().at(-2)
      const from = Number(last.textContent)
      last.focus()
      last.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
      await wait(100)
      const focused = Number(document.activeElement?.textContent ?? 0)
      const inStrip = !!document.activeElement && rail().contains(document.activeElement)
      document.activeElement?.blur?.()
      return { ok: inStrip && focused === from + 1, from, focused, strip: shown() }
    })

    await step("R4g keyboard focus on a square keeps the window still", async () => {
      // The steps before left the window where the user took it. Moving the conversation makes it follow again.
      viewport().scrollTop -= 800
      await until(() => (activeNumber() > 0 ? true : undefined), 3000)
      await wait(300)
      const activeBefore = activeNumber()
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }))
      drawn(activeBefore)?.focus()
      await wait(100)
      const before = shown()
      // The conversation moves on by itself (not the wheel, which would mean the mouse is in use).
      viewport().scrollTop -= 3000
      await wait(700)
      // The square being read is no longer the one that was: 0 when the window does not show it.
      const reading = activeNumber()
      const held = shown() === before && document.activeElement === drawn(activeBefore)
      document.activeElement?.blur?.()
      await wait(400)
      const after = shown()
      return { ok: activeBefore > 0 && reading !== activeBefore && held && after !== before && activeNumber() > 0, activeBefore, before, readingWhileHeld: reading, held, after, active: activeNumber(), windowHasFocus: document.hasFocus() }
    })

    await step("R4h a mark menu closed from the keyboard leaves focus on its square", async () => {
      const number = activeNumber()
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }))
      drawn(number)?.focus()
      await wait(100)
      drawn(number)?.dispatchEvent(new KeyboardEvent("keydown", { key: "ContextMenu", bubbles: true, cancelable: true }))
      const menu = await until(() => document.querySelector(".wp-menu"), 2000)
      const focusInMenu = !!menu.value?.contains(document.activeElement)
      const before = shown()
      viewport().scrollTop -= 3000
      await wait(700)
      const heldUnderMenu = shown() === before
      document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
      await wait(300)
      const closed = !document.querySelector(".wp-menu")
      const focusOnSquare = number > 0 && document.activeElement === drawn(number)
      const stillHeld = shown() === before
      document.activeElement?.blur?.()
      await wait(400)
      return { ok: number > 0 && focusInMenu && heldUnderMenu && closed && focusOnSquare && stillHeld && shown() !== before, number, focusInMenu, heldUnderMenu, closed, focusOnSquare, stillHeld, after: shown(), windowHasFocus: document.hasFocus() }
    })

    await step("R5 mark square 3 red", async () => {
      square(3).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
      const menu = await until(() => document.querySelector(".wp-menu"), 2000)
      await report.shot("R5-menu")
      menu.value?.querySelector(".wp-dot")?.click()
      await wait(400)
      const filter = rail().querySelector(".wp-filter")
      filter?.click()
      await wait(300)
      const only = squares().map((button) => button.textContent)
      filter?.click()
      await wait(300)
      return { ok: square(3).dataset.mark === "red" && !!filter && only.join() === "3" && count() === 230, mark: square(3).dataset.mark, filtered: only }
    })
    await report.phase(JSON.stringify({ result: { ...result, errors: [...errors] }, ids }))
    await wait(600)
    location.reload()
  }

  async function second(input) {
    const ids = input.phase.ids
    Object.assign(result, input.phase.result, { errors })
    errors.unshift(...input.phase.result.errors)

    await step("R5b the mark survives a reload", async () => {
      await open(input.long)
      await until(() => (count() >= 230 ? true : undefined), 15000)
      square(3).click()
      await until(() => (atTop(ids[2]) ? true : undefined), 10000)
      await wait(500)
      await report.shot("R5b-marked")
      return { ok: square(3)?.dataset.mark === "red" && !!rail().querySelector(".wp-filter") && /--wp-mark/.test([...document.querySelectorAll("style")].map((style) => style.textContent).join("")), mark: square(3)?.dataset.mark, badge: badge(ids[2]) }
    })

    let compacted
    await step("R6 the compacted session", async () => {
      await open(input.compacted)
      await until(() => (count() >= 12 ? true : undefined), 10000)
      compacted = (await users()).map((message) => message.id)
      const separator = rail().querySelector(".wp-compaction")
      await report.shot("R6-compacted")
      return { ok: count() === 12 && separator?.previousElementSibling?.textContent === "6" && separator?.nextElementSibling?.textContent === "7", squares: count(), before: separator?.previousElementSibling?.textContent, after: separator?.nextElementSibling?.textContent, title: separator?.getAttribute("title") }
    })

    await step("R7 rewind and redo", async () => {
      await api("post", `/api/session/${input.compacted}/revert/stage`, { messageID: compacted[9] })
      const hidden = await until(() => (count() === 9 ? true : undefined), 6000)
      await api("delete", `/api/session/${input.compacted}/revert`)
      const shown = await until(() => (count() === 12 ? true : undefined), 6000)
      return { ok: !!hidden.value && !!shown.value, afterRewind: hidden.value ? 9 : count(), afterRedo: count() }
    })

    await step("R8 rewind, then a new message", async () => {
      square(11).dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }))
      ;(await until(() => document.querySelector(".wp-menu"), 2000)).value?.querySelectorAll(".wp-dot")[3]?.click()
      await wait(400)
      const marked = square(11)?.dataset.mark
      await api("post", `/api/session/${input.compacted}/revert/stage`, { messageID: compacted[9] })
      await until(() => (count() === 9 ? true : undefined), 6000)
      const keptWhileHidden = !!rail().querySelector(".wp-filter") === false
      await api("post", `/api/session/${input.compacted}/revert/commit`)
      await api("post", `/api/session/${input.compacted}/prompt`, { text: "a new tenth message" })
      await idle(input.compacted)
      const ten = await until(() => (count() === 10 ? true : undefined), 8000)
      await wait(600)
      const now = (await users()).map((message) => message.id)
      return { ok: marked === "blue" && !!ten.value && now.length === 10 && !rail().querySelector(".wp-filter") && squares().every((button) => !button.dataset.mark), marked, squares: count(), serverUsers: now.length, filterWhileHidden: !keptWhileHidden }
    })

    await step("R9 a message sent while the agent is busy", async () => {
      await report.delay("2500")
      await api("post", `/api/session/${input.compacted}/prompt`, { text: "eleventh, slow" })
      await wait(300)
      await api("post", `/api/session/${input.compacted}/prompt`, { text: "twelfth, queued", delivery: "queue" })
      const pending = await until(() => rail()?.querySelector(".wp-pending"), 4000)
      const during = { pending: !!pending.value, numbered: count(), title: pending.value?.getAttribute("title") }
      await report.shot("R9-pending")
      await report.delay("0")
      await idle(input.compacted)
      const done = await until(() => (count() === 12 && !rail().querySelector(".wp-pending") ? true : undefined), 15000)
      return { ok: during.pending && during.numbered === 11 && !!done.value, during, after: count() }
    })

    await step("R10 switching sessions quickly", async () => {
      const seen = new Set()
      const server = ctx.servers.list()[0]
      ctx.tabs.open({ server, id: input.short }, { focus: true })
      ctx.tabs.open({ server, id: input.long }, { focus: true })
      const end = performance.now() + 3000
      while (performance.now() < end) {
        seen.add(`${ctx.sessions.current()?.id === input.long ? "long" : ctx.sessions.current()?.id === input.short ? "short" : "other"}:${count()}`)
        await wait(16)
      }
      const wrong = [...seen].filter((entry) => !["long:0", "long:230", "short:0", "short:3", "other:0", "other:12"].includes(entry))
      return { ok: wrong.length === 0 && seen.has("long:230"), seen: [...seen], wrong }
    })

    await step("R10b a session with one attachment-only message", async () => {
      await open(input.attachments)
      await until(() => (count() === 2 ? true : undefined), 8000)
      const label = square(1)?.getAttribute("aria-label")
      return { ok: count() === 2 && /1 (attachment|adjunto)/.test(label ?? ""), squares: count(), label }
    })

    await step("R11 a subagent session", async () => {
      const child = await api("post", "/api/session", { title: "waypoints · child", parentID: input.short })
      await api("post", `/api/session/${child.id}/prompt`, { text: "first task for the subagent" })
      await idle(child.id)
      await api("post", `/api/session/${child.id}/prompt`, { text: "second task for the subagent" })
      await idle(child.id)
      const opened = await open(child.id)
      await wait(1000)
      const badges = mountedBadges()
      await report.shot("R11-subagent")
      return { ok: opened && !rail() && badges.length > 0 && badges.every(([, content]) => content === "none"), opened, current: ctx.sessions.current()?.id === child.id, rail: !!rail(), badges: badges.map(([, content]) => content) }
    })

    await step("R12 side panel and narrow window", async () => {
      await open(input.long)
      await until(() => (count() >= 230 ? true : undefined), 15000)
      const roomLeft = () => Math.round((document.querySelector("[data-timeline-row][data-message-id]")?.getBoundingClientRect().left ?? 0) - (document.querySelector('[data-slot="session-timeline-visible"]')?.getBoundingClientRect().left ?? 0))
      const before = rail().getBoundingClientRect().left
      const roomBefore = roomLeft()
      ctx.commands.run("review.toggle")
      await wait(1500)
      const during = rail()?.getBoundingClientRect().left
      const roomDuring = roomLeft()
      const compact = rail()?.hasAttribute("data-compact")
      // The app leaves 24 px between the edge of a row and its text. Compact, the strip has to fit there.
      const overText = Math.round((rail()?.getBoundingClientRect().right ?? 0) - (document.querySelector("[data-timeline-row][data-message-id]")?.getBoundingClientRect().left ?? 0) - 24)
      await report.shot("R12-side-panel")
      ctx.commands.run("review.toggle")
      await wait(1200)
      const after = rail()?.getBoundingClientRect().left
      const size = { width: window.outerWidth, height: window.outerHeight }
      await report.resize(JSON.stringify({ width: 700, height: size.height }))
      const gone = await until(() => (!rail() ? true : undefined), 5000)
      const narrowWidth = window.innerWidth
      await report.resize(JSON.stringify(size))
      const again = await until(() => rail(), 5000)
      // The panel opens on the right: the strip stays on the left edge, and goes compact once the text leaves it under 40 px.
      return { ok: during <= before && before - during <= 8 && overText <= 0 && roomDuring < roomBefore && compact === roomDuring < 40 && Math.abs(after - before) <= 2 && !!gone.value && !!again.value, before: Math.round(before), during: Math.round(during ?? 0), roomBefore, roomDuring, overText, compactDuring: compact, after: Math.round(after ?? 0), narrowWidth, hiddenWhenNarrow: !!gone.value, backWhenWide: !!again.value }
    })

    await step("R13 the two settings", async () => {
      const id = `${[...squares()].length}`
      const users230 = (await users()).map((message) => message.id)
      square(229).click()
      await until(() => (atTop(users230[228]) ? true : undefined), 10000)
      const numbered = badge(users230[228])
      ctx.commands.run("opencode-waypoints.toggle")
      const hidden = await until(() => (!rail() ? true : undefined), 3000)
      const numbersStay = badge(users230[228])
      ctx.commands.run("opencode-waypoints.toggle")
      const shown = await until(() => rail(), 3000)
      const toggle = await settingsSwitch("general", /Show the number on each message|Mostrar el número en cada mensaje/)
      await report.shot("R13-settings")
      toggle?.click()
      await wait(600)
      await leaveSettings(input.long)
      const off = mountedBadges().map(([, content]) => content)
      const again = await settingsSwitch("general", /Show the number on each message|Mostrar el número en cada mensaje/)
      again?.click()
      await wait(600)
      await leaveSettings(input.long)
      const on = mountedBadges().map(([, content]) => content)
      return { ok: numbered === '"229"' && !!hidden.value && numbersStay === '"229"' && !!shown.value && !!toggle && off.length > 0 && off.every((content) => content === "none") && on.every((content) => content !== "none") && !!rail(), squaresBefore: id, numbered, railHidden: !!hidden.value, numbersStay, switchFound: !!toggle, off: off.slice(0, 3), on: on.slice(0, 3) }
    })

    await step("R14 the New timeline", async () => {
      const toggle = await settingsSwitch("experimental", /Nueva cronología|New timeline(?! )/i)
      toggle?.click()
      await wait(800)
      const on = toggle?.getAttribute("aria-checked") ?? String(toggle?.checked)
      await leaveSettings(input.long)
      await until(() => (count() >= 230 ? true : undefined), 15000)
      const ids2 = (await users()).map((message) => message.id)
      const next = document.querySelector('[data-timeline-row="UserMessage"]')?.getAttribute("data-timeline")
      const before = trace(ids2, 100)
      square(100).click()
      const arrived = await until(() => (atTop(ids2[99]) ? true : undefined), 10000)
      await wait(500)
      await report.shot("R14-new-timeline")
      const outcome = { ok: on === "true" && next === "next" && count() === 230 && !!arrived.value && activeNumber() === 100 && badge(ids2[99]) === '"100"', switched: on, timeline: next, squares: count(), arrivedMs: arrived.ms, active: activeNumber(), badge: badge(ids2[99]) }
      if (outcome.ok) return outcome
      const after = trace(ids2, 100)
      const late = await until(() => (atTop(ids2[99]) ? true : undefined), 45000)
      return { ...outcome, before, after, lateMs: late.value ? late.ms : null, end: trace(ids2, 100) }
    })

    await step("R15 turning the plugin off", async () => {
      const toggle = await settingsSwitch("plugins", /opencode-waypoints/)
      await report.shot("R15-plugins")
      if (!toggle) return { ok: false, note: "could not find the plugin's switch in Settings; not checked" }
      toggle.click()
      await wait(1500)
      await leaveSettings(input.long)
      await wait(1000)
      const left = document.querySelectorAll(".wp-rail, .wp-preview, .wp-menu").length
      const styles = [...document.querySelectorAll("style")].filter((style) => /\.wp-rail|--wp-mark/.test(style.textContent ?? "")).length
      const badges = mountedBadges().map(([, content]) => content)
      return { ok: left === 0 && styles === 0 && badges.every((content) => content === "none"), elements: left, styles, badges: badges.slice(0, 3) }
    })

    await step("R16 no errors from the plugin", async () => ({ ok: errors.length === 0, errors }))
    result.finished = new Date().toISOString()
    await save(true)
  }

  // The session of two days (dev/check.mjs --days): the day line, and what a gap says it hides.
  async function days(input) {
    const END = "1 … 24 25 26 27 28 29 30"
    const headGap = () => document.querySelector("button.wp-gap")
    const block = () => ({ height: rail().querySelector(".wp-block").getBoundingClientRect().height, slots: document.querySelectorAll(".wp-list > :not(.wp-day)").length })
    const both = () => drawn(15) && drawn(16)
    const reveal = () => { for (let tries = 0; tries < 4 && !both(); tries++) { square(15); square(16) } }
    // The window of the strip follows the reading again once the conversation moves: up, and back to the end.
    const toEnd = async () => {
      viewport().scrollTop -= 1500
      await until(() => (activeNumber() > 0 && activeNumber() < 30 ? true : undefined), 3000)
      await wait(300)
      viewport().scrollTop = viewport().scrollHeight
      return until(() => (shown() === END ? true : undefined), 5000)
    }
    // With the side panel open the strip has no margin of its own and goes compact.
    const compactShot = async (name) => {
      ctx.commands.run("review.toggle")
      await wait(1500)
      const seen = { compact: !!rail()?.hasAttribute("data-compact"), strip: shown(), square: Math.round(squares()[0]?.getBoundingClientRect().width ?? 0) }
      await report.shot(name)
      ctx.commands.run("review.toggle")
      await until(() => (rail() && !rail().hasAttribute("data-compact") ? true : undefined), 5000)
      await wait(1200)
      return seen
    }

    let end
    await step("D1 reading the end, the gap says it hides a day and a compaction", async () => {
      await open(input.days)
      await until(() => (count() >= 30 ? true : undefined), 15000)
      const [before, after] = (await users()).slice(14, 16).map((message) => message.time?.created)
      const midnight = Math.floor(after / 3_600_000) * 3_600_000
      const iso = (time) => (Number.isFinite(time) ? new Date(time).toISOString() : null)
      // What the window takes for its time zone, next to the one it was started with.
      result.days = { hour: input.hour, zone: input.zone, window: { zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: new Date().getTimezoneOffset() }, prompt15: iso(before), prompt16: iso(after), straddle: before < midnight && new Date(midnight).getUTCHours() === input.hour, pixelRatio: window.devicePixelRatio }
      await until(() => (shown() === END ? true : undefined), 5000)
      const gap = headGap()
      const label = gap?.getAttribute("aria-label") ?? ""
      const line = gap ? getComputedStyle(gap, "::before").borderTopStyle : null
      end = block()
      await report.shot("D1-end")
      // The dates are the part after the first "·": without them the compaction would be the only other part.
      const parts = label.split(" · ")
      return { ok: shown() === END && !!gap?.hasAttribute("data-days") && gap.hasAttribute("data-compactions") && line === "dotted" && parts.length === 3 && /\d/.test(parts[1]), strip: shown(), days: gap?.hasAttribute("data-days"), compactions: gap?.hasAttribute("data-compactions"), marks: gap?.dataset.marks ?? null, line, label, ...end }
    })
    await look("D1-compact: the same gap in the compact size", () => compactShot("D1-compact"))

    await step("D2 the day line between 15 and 16 takes no room", async () => {
      reveal()
      await wait(300)
      const lines = [...document.querySelectorAll(".wp-day")]
      const [line] = lines
      const now = block()
      // The same number of slots, or the two heights say nothing about the line.
      const compared = now.slots === end?.slots
      const tops = [14, 15, 16, 17].map((number) => drawn(number)?.getBoundingClientRect().top)
      const box = line?.getBoundingClientRect()
      await report.shot("D2-day-line")
      const outcome = {
        ok: lines.length === 1 && line.previousElementSibling?.textContent === "15" && line.nextElementSibling?.textContent === "16" && !!line.getAttribute("title") && (!compared || Math.abs(now.height - end.height) <= 1),
        strip: shown(), lines: lines.length, before: line?.previousElementSibling?.textContent, after: line?.nextElementSibling?.textContent, title: line?.getAttribute("title"), label: line?.getAttribute("aria-label"),
        heightAtEnd: end?.height, height: now.height, slotsAtEnd: end?.slots, slots: now.slots, heightsCompared: compared,
        // From the top of one square to the top of the next, for 14 to 17: the line sits between 15 and 16.
        pitches: tops.slice(1).map((top, index) => (top === undefined || tops[index] === undefined ? null : Math.round((top - tops[index]) * 100) / 100)),
        lineBox: box ? { height: box.height, width: box.width, belowSquare15: Math.round((box.top - drawn(15).getBoundingClientRect().bottom) * 100) / 100 } : null,
      }
      // No line although the two halves are on either side of the hour: the app did not take the time zone.
      if (lines.length === 0 && result.days?.straddle) result.tzIgnored = outcome.tzIgnored = true
      return outcome
    })

    await step("D3 the gap takes the colours of the marks it hides", async () => {
      await mark(3, 0)
      await mark(5, 3)
      const marked = [drawn(3)?.dataset.mark, drawn(5)?.dataset.mark]
      const back = await toEnd()
      await wait(300)
      const gap = headGap()
      const style = gap ? getComputedStyle(gap) : undefined
      await report.shot("D3-marks")
      return { ok: !!back.value && gap?.dataset.marks === "red blue" && !!style && style.backgroundImage !== "none" && gap.textContent === "…", strip: shown(), marked, marks: gap?.dataset.marks ?? null, dots: [1, 2, 3].map((dot) => gap?.style.getPropertyValue(`--wp-dot-${dot}`)), image: style?.backgroundImage.slice(0, 240), ink: style?.color, text: gap?.textContent, label: gap?.getAttribute("aria-label") }
    })
    await look("D3-hover: the pointer over the gap with dots", async () => {
      const gap = headGap()
      const box = gap.getBoundingClientRect()
      await report.hover(JSON.stringify({ x: Math.round(box.left + box.width / 2), y: Math.round(box.top + box.height / 2) }))
      const over = await until(() => gap.matches(":hover"), 2000)
      await wait(300)
      const style = getComputedStyle(gap)
      const seen = { hovered: !!over.value, ink: style.color, dots: style.backgroundImage !== "none", behind: style.backgroundColor, strip: shown() }
      await report.shot("D3-hover")
      await report.hover(JSON.stringify({ x: window.innerWidth - 8, y: Math.round(window.innerHeight / 2) }))
      const left = await until(() => (!gap.matches(":hover") ? true : undefined), 2000)
      await wait(300)
      return { ...seen, left: !!left.value }
    })
    await look("D3-compact: dots and lines in the compact size", () => compactShot("D3-compact"))
    await look("D3-dots-and-plain: a gap with dots and a plain one", async () => {
      reveal()
      await wait(300)
      const gaps = [...document.querySelectorAll("button.wp-gap")].map((gap) => ({ from: gap.dataset.from, to: gap.dataset.to, days: gap.hasAttribute("data-days"), compactions: gap.hasAttribute("data-compactions"), marks: gap.dataset.marks ?? null, label: gap.getAttribute("aria-label") }))
      await report.shot("D3-dots-and-plain")
      return { strip: shown(), gaps }
    })

    await step("D4 only the marked messages, with the day line between those of different days", async () => {
      // 3 and 5 are of the first day. One more mark on the second, or no line would be due among the marked.
      await mark(20, 2)
      const marked = drawn(20)?.dataset.mark
      const filter = rail().querySelector(".wp-filter")
      filter?.click()
      await until(() => (squares().length === 3 ? true : undefined), 3000)
      await wait(300)
      const lines = [...document.querySelectorAll(".wp-day")]
      const [line] = lines
      await report.shot("D4-only-marked")
      return { ok: !!filter && marked === "green" && shown() === "3 5 ┄ 20" && lines.length === 1 && line.previousElementSibling?.textContent === "5" && line.nextElementSibling?.textContent === "20" && !!line.getAttribute("title"), strip: shown(), marked, lines: lines.length, before: line?.previousElementSibling?.textContent, after: line?.nextElementSibling?.textContent, title: line?.getAttribute("title"), pressed: filter?.getAttribute("aria-pressed") }
    })

    result.finished = new Date().toISOString()
    await save(true)
  }

  // Not a check: sets up the made-up session and takes the picture the guides show.
  async function picture(input) {
    await step("screenshot", async () => {
      await open(input.demo)
      await until(() => (count() >= 10 ? true : undefined), 15000)
      const ids = (await users()).map((message) => message.id)
      await mark(6, 1)
      await mark(9, 2)
      square(8).click()
      await until(() => (atTop(ids[7]) ? true : undefined), 10000)
      await wait(700)
      document.activeElement?.blur?.()
      square(7).dispatchEvent(new MouseEvent("pointerenter"))
      await until(() => document.querySelector(".wp-preview"), 2000)
      await wait(300)
      await report.shot("readme")
      return { ok: count() === 10 && !!document.querySelector("button.wp-gap") && !!document.querySelector(".wp-preview") && !!rail().querySelector(".wp-compaction"), locale: ctx.locale.locale(), squares: count(), marks: squares().filter((button) => button.dataset.mark).length }
    })
    result.finished = new Date().toISOString()
    await save(true)
  }

  ;(async () => {
    const input = JSON.parse(await report.input())
    if (input.skip) return
    // A window the system does not draw gets no animation frames, and the app needs them to scroll.
    const frames = await new Promise((resolve) => { let count = 0; const tick = () => { count++; requestAnimationFrame(tick) }; requestAnimationFrame(tick); setTimeout(() => resolve(count), 500) })
    result.window = { ...input.windows, visibility: document.visibilityState, focus: document.hasFocus(), framesInHalfSecond: frames }
    if (frames === 0 || document.visibilityState !== "visible") {
      result.notDrawn = true
      return save(true)
    }
    await wait(2500)
    await (input.demo ? picture(input) : input.days ? days(input) : input.phase ? second(input) : first(input))
  })().catch((error) => {
    result.fatal = String(error?.stack ?? error).slice(0, 800)
    save(true)
  })
}

module.exports = { default: Plugin.define({ i18n: { en: {} }, setup, main }) }
