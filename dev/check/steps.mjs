// The steps of dev/check.mjs, in order. Each one drives the real app and returns
// { status: "PASS" | "FAIL" | "SKIP", detail }. A step that throws is a FAIL with its message.
// What a step asserts comes from the element tree (keys, rects, text, help, fill, selection,
// focus), from the helper plugin (the routed session, the message being read, slot props,
// console lines) or from the session's own server; shots are saved for what only eyes can judge.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { startCompositor } from "../real/compositor.mjs"
import { overlap, readFooters, readMenu, readStrip, textsUnder } from "./drive.mjs"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const pass = (detail = "") => ({ status: "PASS", detail })
const fail = (detail) => ({ status: "FAIL", detail })
const skip = (detail) => ({ status: "SKIP", detail })
function expect(condition, message) {
  if (!condition) throw new Error(message)
}
/** Polls `probe` until it gives something truthy; resolves with its last value. */
async function until(probe, timeout = 10_000, every = 200) {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    last = await probe()
    if (last) return last
    await sleep(every)
  }
  return last
}

const MARK = { red: "#e5484dff", orange: "#f76b15ff", green: "#30a46cff", blue: "#3e63ddff", purple: "#8e4ec6ff" }
const INK = { red: "#141414ff", orange: "#141414ff", green: "#141414ff", blue: "#ffffffff", purple: "#ffffffff" }
const colorOf = (fill) => Object.keys(MARK).find((name) => MARK[name] === fill)

// ---- Small tools over the context.

const elements = (c) => c.app.ins.elements()
const overlapping = (s) => s.entries.some((e, i) => i > 0 && (s.place === "header" ? e.rect[0] < s.entries[i - 1].rect[0] + s.entries[i - 1].rect[2] - 1 : e.rect[1] < s.entries[i - 1].rect[1] + s.entries[i - 1].rect[3] - 1))
/** The strip once it is still: while the window pages, the old and new entries are both in the tree. */
export const strip = async (c) => {
  let s
  for (let i = 0; i < 20; i++) {
    s = readStrip(await elements(c))
    if (!overlapping(s)) return s
    await sleep(100)
  }
  return s
}
const state = (c) => c.helper.order("state")
const list = async (c, sessionId) => c.numbering(await c.api.messages(sessionId))
const describeStrip = (s) =>
  s.entries.map((e) => (e.kind === "square" ? `${e.number}${e.selected ? "*" : ""}${colorOf(e.fill) ? `(${colorOf(e.fill)})` : ""}` : e.kind === "gap" ? `[${e.from}–${e.to}]` : e.kind === "day" ? "~day~" : e.kind === "compaction" ? "=cmp=" : e.kind)).join(" ")
const square = (s, number) => s.squares.find((entry) => entry.number === number)
/** The app writes a snapshot only inside its own folder or the temp folder: it goes to the profile, then to the shots folder. */
export const shot = async (c, name) => {
  const inside = join(c.profile.root, "snaps")
  mkdirSync(inside, { recursive: true })
  await c.app.ins.snap(join(inside, `${name}.png`))
  const path = join(c.shots, `${name}.png`)
  if (path !== join(inside, `${name}.png`)) copyFileSync(join(inside, `${name}.png`), path)
  return path
}
/** A real pointer click at the centre of a rect of the window (the screen is 32 points lower: gnome-shell's top bar). */
const pointer = (c, verb, rect) => c.tool("input.py", verb, Math.round(rect[0] + rect[2] / 2), Math.round(rect[1] + rect[3] / 2 + 32))

const headers = (tree) => tree.filter((e) => /^You · #\d+$/.test(e.text ?? ""))
const center = ({ rect: [x, y, w, h] }) => [Math.round(x + w / 2), Math.round(y + h / 2 + 32)]

/** Read the real floating card while the virtual pointer is still over the square. */
async function checkPreview(c, before, entry, question, reply) {
  const count = (tree, text) => tree.filter((e) => e.text === text).length
  const tree = await until(async () => {
    const current = await elements(c)
    return headers(current).some((e) => e.text === `You · #${entry.number}`) ? current : null
  }, 3500, 100)
  expect(tree && headers(tree).length === 1, `expected one preview for #${entry.number}`)
  // It opens away from the edge the strip is next to: to the left of a column, below the header's row.
  const at = headers(tree)[0].rect
  const away = readStrip(tree).place === "edge" ? at[0] < entry.rect[0] : at[1] >= entry.rect[1] + entry.rect[3]
  expect(away, `the preview, at ${at.map(Math.round)}, does not open away from the square, at ${entry.rect.map(Math.round)}`)
  for (const text of [question, "Assistant", reply]) {
    expect(count(tree, text) === count(before, text) + 1, `preview #${entry.number} is missing ${text}`)
  }
  const current = square(readStrip(tree), entry.number)
  expect(current?.rect.every((v, i) => v === entry.rect[i]), "the square moved on hover")
}
/** Where the strip goes in a wide window. A narrow one has no session header: there it is at the edge. */
const home = () => "header"
/** For two seconds the strip keeps its place and its size: a short one that fits must not grow back and shrink again. */
async function checkSteady(c) {
  const seen = []
  for (let n = 0; n < 16; n++) {
    const at = readStrip(await elements(c)).column?.map(Math.round).join(",") ?? "nowhere"
    if (seen.at(-1) !== at) seen.push(at)
    await sleep(120)
  }
  expect(seen.length === 1, `the strip does not stay still: ${seen.slice(0, 6).join(" → ")}`)
}
/** Drawn once, where it should be, with every square and number whole and nothing of the app's text under it. */
function checkPlace(all, place) {
  const s = readStrip(all)
  expect(s.drawn, "the strip is not drawn")
  expect(s.places.length === 1 && s.place === place, `the strip is in ${s.places.join(" and ")}, not in ${place}`)
  if (place === "edge") expect(s.column[2] === 34, `column ${s.column[2]} pt wide`)
  else expect(s.column[3] === 28, `row ${s.column[3]} pt high`)
  // The inspector of OpenCode Desktop 2.6.1 measures no text's ink: there a number counts as wide as its square.
  const inks = all.some((each) => each.inkBounds)
  for (const entry of s.squares) {
    expect(entry.glyphs || !inks || place === "edge", `the number ${entry.number} gives no ink to measure`)
    const [x, , w] = entry.glyphs ?? entry.rect
    expect(x >= entry.rect[0] && x + w <= entry.rect[0] + entry.rect[2], `the number ${entry.number} is wider than its square: ${entry.glyphs} in ${entry.rect}`)
  }
  const under = textsUnder(all, s)
  expect(!under.length, `the strip covers ${under.slice(0, 3).map((each) => `"${each.text.slice(0, 30)}" ${each.rect.map(Math.round)}`).join("; ")}`)
  const header = all.find((each) => each.key === "session-header")
  expect(place !== "header" || header, "no session header around the strip")
  if (place === "header") {
    const [x, y, w, h] = header.rect
    expect(s.column[0] >= x && s.column[1] >= y && s.column[0] + s.column[2] <= x + w && s.column[1] + s.column[3] <= y + h, `the strip ${s.column.map(Math.round)} is not whole in the header ${header.rect.map(Math.round)}`)
    // The app's own things in the header (its title, usage ring and buttons) keep their place. A title 1 pt high is for screen readers only.
    const own = all.filter((each) => each.path.includes("/session-header/") && !each.path.includes("js:opencode-waypoints:") && (each.text?.trim() || each.role === "button") && each.rect[2] > 1 && each.rect[3] > 1 && each.opacity > 0)
    const hit = own.find((each) => overlap(s.column, each.rect))
    expect(own.length && !hit, `the strip ${s.column.map(Math.round)} is over the header's ${hit?.key ?? hit?.text} ${hit?.rect.map(Math.round)}`)
  }
  return s
}
const escape = (c) => c.app.ins.key("Escape")
/**
 * Opens Settings as a user does with the keyboard: Ctrl+, (mod+comma). OpenCode Desktop 2.6.1 also
 * had a gear in the top bar (`nav-settings`); 2.6.4 has none, so the shortcut serves both.
 */
async function openSettings(c) {
  await c.tool("input.py", "key", "ffe3", "2c")
  return until(async () => (await elements(c)).find((each) => each.key === "settings-page"), 5000)
}

/**
 * Settings › Appearance › Color scheme, as a user picks it ("Light", "Dark" or "System"). The
 * inspector's window.appearance does not do it: the app keeps its own setting (System).
 */
export async function colorScheme(c, name) {
  await openSettings(c)
  await until(async () => (await elements(c)).find((each) => each.key === "settings-nav-appearance"), 5000)
  await c.app.ins.action("settings-nav-appearance", "click")
  await until(async () => (await elements(c)).find((each) => each.key === "settings-color-scheme-select-trigger"), 5000)
  await c.app.ins.action("settings-color-scheme-select-trigger", "click")
  const option = await until(async () => (await elements(c)).find((each) => ["menuitem", "option", "menuitemradio"].includes(each.role) && (each.label === name || each.text === name)), 5000)
  if (!option) {
    const seen = (await elements(c)).filter((each) => ["menuitem", "option", "menuitemradio"].includes(each.role)).map((each) => `${each.role} ${each.key} ${each.label ?? each.text}`)
    throw new Error(`no "${name}" in the colour scheme list (${seen.join("; ") || "no options"})`)
  }
  await c.app.ins.action(option.key, "click")
  await sleep(800)
  await escape(c)
  await sleep(1200)
}

/** Routes the session and waits until its strip is drawn (or `drawn: false` is expected). */
export async function open(c, sessionId, { drawn = true, timeout = 15_000 } = {}) {
  await c.helper.order("open", { sessionId })
  await until(async () => (await state(c)).routed === sessionId, timeout)
  if (!drawn) {
    await sleep(2500)
    return strip(c)
  }
  const s = await until(async () => {
    const now = await strip(c)
    return now.drawn && now.squares.length > 0 ? now : null
  }, timeout)
  expect(s?.drawn, `the strip of ${sessionId} was not drawn within ${timeout / 1000} s`)
  return s
}

/** The number of the user message the app is reading (the active message, or the question its reply answers). */
async function reading(c, sessionId) {
  const [now, numbers] = await Promise.all([state(c), list(c, sessionId)])
  return now.active ? (numbers.numberOf.get(now.active) ?? numbers.answerOf.get(now.active)) : undefined
}

/** The message being read once it stops changing for a second (a jump that scrolls has landed). */
export async function settled(c, sessionId, timeout = 8000) {
  const end = Date.now() + timeout
  let last = await reading(c, sessionId)
  let since = Date.now()
  while (Date.now() < end) {
    await sleep(200)
    const now = await reading(c, sessionId)
    if (now !== last) {
      last = now
      since = Date.now()
    } else if (Date.now() - since >= 1000) break
  }
  return last
}

/** Every jump the steps made from the strip: the square asked for, and the one selected once it landed. */
async function noteJump(c, how, asked, sessionId) {
  // The first jump of a run can take most of a second: "unchanged for a second" alone could be a jump
  // that has not started to move. One that never gets there still reads the old message after this.
  await until(async () => (await reading(c, sessionId)) === asked, 6000, 100)
  const read = await settled(c, sessionId)
  const s = await strip(c)
  const selected = s.squares.find((entry) => entry.selected)?.number
  const marked = Boolean(colorOf(square(s, asked)?.fill))
  ;(c.jumps ??= []).push({ how, asked, read, selected, marked })
  return read
}

/** Presses gaps until the square `number` is in the window. A press moves the window by about a page. */
export async function bring(c, number) {
  for (let i = 0; i < 80; i++) {
    const s = await strip(c)
    if (square(s, number)) return s
    const gaps = s.entries.filter((entry) => entry.kind === "gap")
    const gap = gaps.find((entry) => entry.from <= number && number <= entry.to)
    expect(gap, `no square or gap holds ${number}: ${describeStrip(s)}`)
    await c.app.ins.action(gap.key, "click")
    await sleep(200)
  }
  throw new Error(`square ${number} never came into the window`)
}

/** Marks a square through its own right-click menu (Menu.OpenAsync, "Mark ▸ colour"). */
export async function markSquare(c, number, color) {
  const s = await strip(c)
  const target = square(s, number)
  expect(target, `square ${number} not shown: ${describeStrip(s)}`)
  await c.app.ins.action(target.key, "contextMenu")
  const menu = await until(async () => readMenu(await elements(c)), 5000)
  expect(menu, "the square's menu did not open")
  await c.app.ins.action("popup-item-mark", "click")
  const child = await until(async () => (await elements(c)).find((each) => each.key === `popup-item-mark:${color}`), 5000)
  expect(child, `the "Mark" submenu has no ${color}`)
  await c.app.ins.action(child.key, "click")
  const marked = await until(async () => square(await strip(c), number)?.fill === MARK[color], 5000)
  expect(marked, `square ${number} did not turn ${color}`)
  return menu
}

/** The app's prompt dialog, when it is open: its title and its field's text. */
const dialogOf = (all) => {
  const card = all.find((each) => each.key === "plugin-prompt-card")
  const field = card && all.find((each) => each.path.startsWith(`${card.path}/`) && each.key === "input")
  return field ? { title: card.label, text: field.text ?? "", focused: field.focused === true } : undefined
}

/** Opens the name dialog of a marked square from its menu; resolves with the row picked and the dialog, the caret in its field. */
async function nameDialog(c, number) {
  await c.app.ins.action(square(await strip(c), number).key, "contextMenu")
  const menu = await until(async () => readMenu(await elements(c)), 5000)
  const row = menu?.rows.find((each) => each.key === "popup-item-name")
  expect(row && !row.disabled, `no name row to pick on square ${number}: ${JSON.stringify(row)}`)
  await c.app.ins.action("popup-item-name", "click")
  const dialog = await until(async () => {
    const now = dialogOf(await elements(c))
    return now?.focused ? now : null
  }, 5000)
  expect(dialog, "the name dialog did not open with the caret in its field")
  return { row: row.label, ...dialog }
}

/** Names a marked square with any text: cut from the composer and pasted in the dialog, as the virtual keyboard only types ASCII. */
export async function nameMark(c, number, text) {
  await c.helper.order("draft", { text })
  await c.helper.order("focusComposer")
  await c.tool("input.py", "key", "ffe3", "61")
  await c.tool("input.py", "key", "ffe3", "78")
  expect(await until(async () => (await composer(c)).text === "", 5000), "the text was not cut from the composer")
  await nameDialog(c, number)
  await c.tool("input.py", "key", "ffe3", "61")
  await c.tool("input.py", "key", "ffe3", "76")
  expect(await until(async () => dialogOf(await elements(c))?.text === text, 5000), `the dialog's field reads ${visible(dialogOf(await elements(c))?.text)}`)
  await c.app.ins.action("plugin-prompt-confirm", "click")
  expect(await until(async () => !dialogOf(await elements(c)), 5000), "the name dialog did not close")
}

/** Opens the app's own menu of a message with a real right click on it. */
async function messageMenu(c, messageKey) {
  const all = await elements(c)
  const message = all.find((each) => each.key === messageKey)
  expect(message, `${messageKey} is not in the window`)
  const bubble = all.find((each) => each.path.startsWith(`${message.path}/`) && each.key === "bubble") ?? message
  expect(bubble.rect[1] > 50 && bubble.rect[1] + bubble.rect[3] < 840, `${messageKey} is not on screen (${bubble.rect})`)
  await pointer(c, "rclick", bubble.rect)
  const menu = await until(async () => readMenu(await elements(c)), 5000)
  expect(menu, `no menu opened on ${messageKey} (right click at ${bubble.key ?? "message"} ${bubble.rect.map(Math.round)})`)
  return menu
}

/** Waypoints' colour rows in the app's message menu ("Mark <colour>", "Remove mark"), not "Use again". */
const markRows = (menu) => menu.rows.filter((row) => /^popup-item-plugin-msg:opencode-waypoints\.(mark\.|unmark$)/.test(row.key ?? ""))

/**
 * Waypoints' marks, or their names, as the app stored them: `state` (name `plugin.opencode-waypoints`,
 * key `marks` or `names`) of the profile's app database. The app holds the database locked while it runs, so a
 * copy of it (with its write-ahead log) is read inside the profile, then deleted.
 */
async function storedMarks(c, store = "marks") {
  const script = `
import json, os, shutil, sqlite3, sys, tempfile
src = os.path.join(sys.argv[1], "rune/data/rune-opencode/opencode.sqlite")
tmp = tempfile.mkdtemp(dir=sys.argv[1])
try:
    for ext in ("", "-wal", "-shm"):
        if os.path.exists(src + ext): shutil.copy(src + ext, os.path.join(tmp, "db" + ext))
    row = sqlite3.connect(os.path.join(tmp, "db")).execute("select value from state where name = 'plugin.opencode-waypoints' and key = ?", (sys.argv[2],)).fetchone()
    print(row[0] if row else "null")
finally:
    shutil.rmtree(tmp)
`
  const { stdout } = await c.profile.exec("python3", ["-I", "-c", script, c.profile.root, store], { timeout: 30_000 })
  return JSON.parse(stdout.trim() || "null")
}

/** Types `text` with the virtual keyboard (X keysyms of ASCII letters are their codes). */
async function type(c, text) {
  for (const char of text) await c.tool("input.py", "key", char.charCodeAt(0).toString(16))
}

/** A text with every character past ASCII but the arrow spelled out: "4:37\u{202F}PM" shows its narrow space. */
const visible = (text) => JSON.stringify(String(text ?? "")).replace(/[^\x20-\x7e↑·]/gu, (char) => `\\u{${char.codePointAt(0).toString(16).toUpperCase()}}`)

/**
 * The footers under the replies of `sessionId` on screen, each with the time the app itself gives
 * for its question (the helper's I18n.Date, worked out apart from Waypoints) and the text expected.
 */
async function footersWithTimes(c, sessionId) {
  const [numbers, all] = await Promise.all([list(c, sessionId), elements(c)])
  const footers = readFooters(all).filter((f) => f.sessionId === sessionId)
  const out = []
  for (const f of footers) {
    const question = numbers.answerOf.get(f.messageId)
    const created = numbers.all.find((m) => m.id === numbers.users[(question ?? 0) - 1])?.time?.created
    const time = typeof created === "number" ? await c.helper.order("timeText", { ms: created }) : undefined
    out.push({ ...f, question, style: time?.style, expected: time ? `↑ #${question} · ${time.text}` : undefined })
  }
  return out
}

/** The routed session's composer: its text, whether the screen has one and whether it holds the keyboard. */
const composer = (c) => c.helper.order("composer")

/** A session of two sample questions for "Use again": the first with an attachment and text, the second text only. */
async function reuseSession(c) {
  if (c.reuse) return c.reuse
  const sandbox = join(c.profile.root, "work", "sandbox")
  const id = (await c.api.post("/api/session", { title: "waypoints · use again", location: { directory: sandbox } })).id
  const uri = `data:text/plain;base64,${Buffer.from("a sample note\n").toString("base64")}`
  const texts = ["Sample question with a note", "Sample question to use again"]
  await c.api.post(`/api/session/${id}/prompt`, { text: texts[0], files: [{ uri, name: "note.txt" }] })
  await c.api.post(`/api/experimental/session/${id}/wait`)
  await c.api.post(`/api/session/${id}/prompt`, { text: texts[1] })
  await c.api.post(`/api/experimental/session/${id}/wait`)
  c.reuse = { id, texts }
  return c.reuse
}

/** Waits until the composer holds `text` (inserted by "Use again"); resolves with the composer, or the last one seen. */
async function composerWith(c, text, timeout = 6000) {
  let last
  const found = await until(async () => {
    last = await composer(c)
    return last.text.includes(text) ? last : null
  }, timeout)
  return found ?? last
}

// ---- The steps.

export const STEPS = [
  {
    id: "E0",
    title: "the app's engine has the builtins the source uses past ES2020",
    run: (c) => {
      const engine = c.setup?.engine ?? {}
      const missing = ["toReversed", "toSorted", "at", "fromEntries"].filter((name) => engine[name] !== "function")
      return missing.length ? fail(`missing: ${missing.join(", ")}`) : pass(`Array toReversed/toSorted/at and Object.fromEntries are functions; Intl is ${engine.intl}`)
    },
  },
  {
    id: "P0",
    title: "both plugins run in the window",
    run: async (c) => {
      const ping = await c.helper.order("ping")
      expect(ping.plugins?.includes("opencode-waypoints"), `plugins running: ${ping.plugins}`)
      return pass(`plugins: ${ping.plugins.join(", ")}; contract ${ping.contract}`)
    },
  },
  {
    id: "R1",
    title: "230 messages: the window, the column and the message being read",
    run: async (c) => {
      const sid = c.sessions.long
      const s = await open(c, sid)
      const settled = await until(async () => {
        const now = await strip(c)
        return square(now, 230) && now.squares.some((entry) => entry.selected) ? now : null
      })
      expect(settled, `no square 230 or none selected: ${describeStrip(s)}`)
      const covered = []
      for (const entry of settled.entries) {
        if (entry.kind === "square") covered.push(entry.number)
        if (entry.kind === "gap") for (let n = entry.from; n <= entry.to; n++) covered.push(n)
      }
      const sorted = [...covered].sort((a, b) => a - b)
      expect(sorted.length === 230 && sorted.every((n, i) => n === i + 1), `squares and gaps do not cover 1–230 once each: ${describeStrip(settled)}`)
      const slots = settled.entries.filter((entry) => ["square", "gap", "pending"].includes(entry.kind)).length
      expect(slots >= 5 && slots <= 9, `${slots} slots`)
      checkPlace(await elements(c), home(c))
      const selected = settled.squares.find((entry) => entry.selected)
      const read = await reading(c, sid)
      expect(selected.number === read, `selected square ${selected.number}, the app reads ${read}`)
      expect(square(settled, 1), "square 1 is not shown")
      await shot(c, "r1-long-light")
      c.r1 = { selected: selected.number }
      return pass(`${describeStrip(settled)} · ${slots} slots · in the ${settled.place}, column ${settled.column[2]} pt · selected ${selected.number} = message the app reads`)
    },
  },
  {
    id: "R2",
    title: "jump to message 3, not loaded yet",
    run: async (c) => {
      const sid = c.sessions.long
      const numbers = await list(c, sid)
      const target = numbers.users[2]
      const loadedBefore = await c.helper.order("loaded", { sessionId: sid, messageId: target })
      const s = await bring(c, 3)
      const before = await reading(c, sid)
      const started = Date.now()
      await c.app.ins.action(square(s, 3).key, "click")
      // While it looks, the square blinks (loop) and its help says so.
      let blinking = null
      const landed = await until(
        async () => {
          const now = await strip(c)
          const three = square(now, 3)
          if (three?.loopPhase !== null && three?.loopPhase !== undefined) blinking ??= { phase: three.loopPhase, help: three.help }
          return (await reading(c, sid)) === 3 && three?.selected ? now : null
        },
        10_000,
        100,
      )
      const ms = Date.now() - started
      const toast = (await elements(c)).find((each) => /Couldn't go to message/.test(each.text ?? ""))
      expect(landed, `the app reads ${await reading(c, sid)} after 10 s (toast: ${toast?.text ?? "none"})`)
      expect(!toast, `toast: ${toast?.text}`)
      c.r2 = { blinking }
      ;(c.jumps ??= []).push({ how: "R2 click, not loaded", asked: 3, read: 3, selected: 3 })
      return pass(`was reading ${before}; message 3 ${loadedBefore ? "was" : "was not"} loaded; landed in ${ms} ms; blink seen: ${blinking ? `loopPhase ${blinking.phase}, help "${blinking.help}"` : "no"}`)
    },
  },
  {
    id: "R3",
    title: "↩ goes back to where the user was",
    run: async (c) => {
      const sid = c.sessions.long
      const s = await strip(c)
      expect(s.back.on, "no ↩ after the jump")
      await c.app.ins.action("back:on", "click")
      const back = await until(async () => {
        const read = await reading(c, sid)
        return read !== undefined && read >= 225 ? read : null
      }, 10_000)
      expect(back, `after ↩ the app reads ${await reading(c, sid)}`)
      const after = await strip(c)
      return pass(`back at ${back}; ↩ ${after.back.on ? "still shown" : "gone"} · ${describeStrip(after)}`)
    },
  },
  {
    id: "R3c",
    title: "the go-back command goes back to where the user was",
    run: async (c) => {
      const sid = c.sessions.long
      await open(c, sid)
      const before = await settled(c, sid)
      expect(before !== undefined, "the app reads no message before the jump")
      // Far enough from the end for the conversation to put it on top (the last screenful cannot be).
      const s = await bring(c, 200)
      await c.app.ins.action(square(s, 200).key, "click")
      const jumped = await noteJump(c, "R3c click", 200, sid)
      expect(jumped === 200, `the jump to 200: the app reads ${jumped}`)
      expect((await strip(c)).back.on, "no ↩ after the jump")
      // As the other command steps: the helper runs the command through the app's Commands service.
      const ran = await c.helper.order("command", { id: "opencode-waypoints.back" })
      expect(ran === true, "the go-back command did not run")
      // The last screenful can never be on top: from there, any message of it counts as back.
      const home = (read) => read !== undefined && (before >= 225 ? read >= 225 : read === before)
      const back = await until(async () => {
        const read = await reading(c, sid)
        return home(read) ? read : null
      }, 10_000)
      expect(back, `after the go-back command the app reads ${await reading(c, sid)}, not ${before}`)
      await sleep(800)
      const after = await strip(c)
      expect(!after.back.on, "↩ still shown after going back")
      return pass(`was reading ${before}; jumped to 200; the go-back command (Commands.Run) brought it back to ${back}; ↩ gone · ${describeStrip(after)}`)
    },
  },
  {
    id: "R4",
    title: "the same square twice leaves one way back",
    run: async (c) => {
      const sid = c.sessions.long
      await open(c, sid)
      // Far enough from the end for the conversation to put it on top (the last screenful cannot be).
      let s = await bring(c, 210)
      const target = square(s, 210)
      await c.app.ins.action(target.key, "click")
      const first = await noteJump(c, "R4 click", 210, sid)
      expect(first !== undefined && Math.abs(first - 210) <= 1, `first click on 210: the app reads ${first}`)
      s = await strip(c)
      expect(s.back.on, "no ↩ after the first click")
      const again = square(s, 210)
      expect(again, `square 210 not shown after the first click: ${describeStrip(s)}`)
      await c.app.ins.action(again.key, "click")
      const second = await noteJump(c, "R4 second click", 210, sid)
      expect(Math.abs(second - 210) <= 1, `second click on 210: the app reads ${second}`)
      await c.app.ins.action("back:on", "click")
      const back = await until(async () => {
        const read = await reading(c, sid)
        return read >= 225 ? read : null
      })
      expect(back, `↩ after two clicks: reads ${await reading(c, sid)}`)
      await sleep(800)
      s = await strip(c)
      expect(!s.back.on, "↩ still shown: the second click pushed a second way back")
      return pass(`clicked 210 twice (the app read ${first}, then ${second}); one ↩ went back to ${back} and ↩ is gone`)
    },
  },
  {
    id: "R17",
    title: "keyboard: go to the strip, ArrowUp/ArrowDown move, Enter jumps",
    run: async (c) => {
      const sid = c.sessions.long
      await open(c, sid)
      // Away from the last screenful, which can never be on top: to 120 first.
      const away = await bring(c, 120)
      await c.app.ins.action(square(away, 120).key, "click")
      await noteJump(c, "R17 click", 120, sid)
      const start = await reading(c, sid)
      const ran = await c.helper.order("command", { id: "opencode-waypoints.focus" })
      expect(ran === true, "the focus command did not run")
      await sleep(600)
      let s = await strip(c)
      const focused = (await elements(c)).find((each) => each.focused && (each.key ?? "").startsWith("sq:"))
      await shot(c, "r17-focus")
      await c.app.ins.key("ArrowUp")
      await sleep(250)
      await c.app.ins.key("ArrowUp")
      await sleep(250)
      await c.app.ins.key("ArrowDown")
      await sleep(400)
      await shot(c, "r17-cursor")
      // The cursor is an outline, which the tree does not give: Enter shows where it is.
      s = await strip(c)
      const startSquare = focused && s.squares.find((entry) => entry.key === focused.key)?.number
      expect(focused, "the focus command put the keyboard focus on no square")
      expect(startSquare === start, `focus on square ${startSquare}, the app reads ${start}`)
      const cursor = start - 1
      await c.app.ins.key("Enter")
      const read = await noteJump(c, "R17 Enter", cursor, sid)
      expect(read === cursor, `Enter after Up, Up, Down from ${start}: the app reads ${read}, not ${cursor}`)
      return pass(`focus on square ${startSquare} (the one being read); Up, Up, Down, Enter jumped to ${read}; cursor ring: see r17-cursor.png`)
    },
  },
  {
    id: "R5",
    title: "mark red from a square's menu, and the ★ filter",
    run: async (c) => {
      const sid = c.sessions.long
      await c.app.ins.action("back:on", "click").catch(() => {})
      await sleep(1500)
      let s = await strip(c)
      const target = s.squares.find((entry) => !entry.selected && entry.number > 220)
      expect(target, `no square to mark: ${describeStrip(s)}`)
      const menu = await markSquare(c, target.number, "red")
      const numberRow = menu.rows.find((row) => row.key === "popup-item-number")
      const unmark = menu.rows.find((row) => row.key === "popup-item-unmark")
      expect(numberRow?.disabled && /#\d+/.test(numberRow.label), `number row: ${JSON.stringify(numberRow)}`)
      s = await strip(c)
      const red = square(s, target.number)
      expect(red.ink === INK.red, `number on red is ${red.ink}`)
      // The name a screen reader gets: the colour on the marked square, only the number on the others.
      expect(red.label === `Message ${target.number}, marked red`, `the red square's name is "${red.label}"`)
      const unmarked = s.squares.filter((entry) => entry.number !== target.number)
      expect(unmarked.every((entry) => entry.label === `Message ${entry.number}`), `names of the unmarked squares: ${unmarked.map((entry) => entry.label).join(" | ")}`)
      expect(s.star.on, "no ★ with a mark")
      await c.app.ins.action("star:on", "click")
      const filtered = await until(async () => {
        const now = await strip(c)
        return now.squares.length === 1 && now.squares[0].number === target.number ? now : null
      }, 5000)
      expect(filtered, `★ did not leave only the marked square: ${describeStrip(await strip(c))}`)
      await c.app.ins.action("star:on", "click")
      const all = await until(async () => ((await strip(c)).squares.length > 1 ? true : null), 5000)
      expect(all, "★ again did not show every square")
      c.r5 = { id: target.id, number: target.number }
      return pass(`square ${target.number} red (ink ${red.ink}, name "${red.label}"); menu: "${numberRow.label}" disabled, "Mark ▸", "Remove mark" ${unmark?.disabled ? "disabled" : "enabled"}; ★ showed only ${target.number}, again showed all`)
    },
  },
  {
    id: "N1",
    title: "name a mark: the dialog, the card, the square's name; Escape changes nothing, an empty one removes it",
    run: async (c) => {
      if (!c.r5) return skip("R5 did not mark")
      const number = c.r5.number
      const plain = `Message ${number}, marked red`
      const label = async (want) => until(async () => square(await strip(c), number)?.label === want, 5000)
      // Off on a square without a mark.
      const other = (await strip(c)).squares.find((entry) => !colorOf(entry.fill))
      await c.app.ins.action(other.key, "contextMenu")
      const off = (await until(async () => readMenu(await elements(c)), 5000))?.rows.find((row) => row.key === "popup-item-name")
      await escape(c)
      await sleep(400)
      expect(off?.label === "Add a name…" && off.disabled, `name row of an unmarked square: ${JSON.stringify(off)}`)
      // Typed with the keyboard and saved with Enter: the dialog opens with the caret in its field.
      const first = await nameDialog(c, number)
      expect(first.row === "Add a name…" && first.title === `Name of the mark · Message #${number}` && first.text === "", `dialog: ${JSON.stringify(first)}`)
      await shot(c, "n1-dialog")
      await type(c, "Plan b")
      await c.app.ins.key("Enter")
      expect(await label(`${plain}: Plan b`), `the square's name is "${square(await strip(c), number)?.label}"`)
      // The card, with a real pointer over the square.
      const at = square(await strip(c), number)
      const hovering = c.tool("input.py", "hover", ...center(at), 5)
      try {
        const card = await until(async () => {
          const all = await elements(c)
          const you = headers(all).find((each) => each.text === `You · #${number}`)
          const name = all.find((each) => each.text === "Plan b")
          return you && name ? { you, name } : null
        }, 4000, 100)
        expect(card, "no card with the name")
        expect(card.name.rect[1] < card.you.rect[1], "the name is not at the top of the card")
        await sleep(600)
        await shot(c, "n1-card")
      } finally {
        await hovering
        await c.tool("input.py", "move", 700, 300)
      }
      // Escape changes nothing; the dialog opens with the name it has.
      const again = await nameDialog(c, number)
      expect(again.row === "Change the name…" && again.text === "Plan b", `dialog again: ${JSON.stringify(again)}`)
      await escape(c)
      expect(await until(async () => !dialogOf(await elements(c)), 3000), "Escape did not close the dialog")
      expect(await label(`${plain}: Plan b`), "Escape changed the name")
      // Another name over the one it has.
      await nameDialog(c, number)
      await c.tool("input.py", "key", "ffe3", "61")
      await type(c, "Plan c")
      await c.app.ins.key("Enter")
      expect(await label(`${plain}: Plan c`), `renamed, the square's name is "${square(await strip(c), number)?.label}"`)
      // Emptied and saved: no name, still marked.
      await nameDialog(c, number)
      await c.tool("input.py", "key", "ffe3", "61")
      await c.app.ins.key("Backspace")
      await c.app.ins.action("plugin-prompt-confirm", "click")
      expect(await label(plain), `saved empty, the square's name is "${square(await strip(c), number)?.label}"`)
      // Pasted, past the limit and with more than ASCII: cut to 60 characters. R5b looks for it after a restart.
      // The braces are those of the app's own texts: a name is never read as one.
      const long = `Décision : cache {{number}} {{name}} 名前 ${"x".repeat(60)}`
      await nameMark(c, number, long)
      c.r5.name = [...long].slice(0, 60).join("")
      expect(await label(`${plain}: ${c.r5.name}`), `pasted, the square's name is ${visible(square(await strip(c), number)?.label)}`)
      return pass(`"${off.label}" disabled without a mark; typed "Plan b" + Enter: "${plain}: Plan b", on top of the card; Escape kept it; changed to "Plan c"; saved empty: no name, still red; ${[...long].length} characters pasted: ${[...c.r5.name].length} kept`)
    },
  },
  {
    id: "R12",
    title: "side panel open: the strip overlaps nothing; Settings: nothing of the plugin over it",
    run: async (c) => {
      const sid = c.sessions.long
      await c.app.ins.action("side-toggle", "click")
      await sleep(1500)
      let all = await elements(c)
      const panel = all.find((each) => each.key === "side-panel")
      const s = checkPlace(all, home(c))
      await checkSteady(c)
      const conversation = all.find((each) => each.key === `scroll-${sid}`) ?? all.find((each) => (each.key ?? "").startsWith(`timeline-stage-${sid}`))
      expect(panel && panel.opacity > 0.5, `side panel not open (${panel?.rect}, opacity ${panel?.opacity})`)
      // At the window's edge it has a column of its own; in the conversation it stands beside its text.
      const hits = [panel, s.place === "edge" && conversation].filter((each) => each && overlap(s.column, each.rect)).map((each) => `${each.key} ${each.rect.map(Math.round)}`)
      await shot(c, "r12-side-panel")
      await c.app.ins.action("side-toggle", "click")
      await sleep(1000)
      expect(!hits.length, `strip ${s.column} overlaps ${hits.join("; ")}`)
      const settings = await openSettings(c)
      expect(settings, "Settings did not open")
      all = await elements(c)
      const mine = all.filter((each) => each.path.includes("js:opencode-waypoints:") && each.rect[2] > 0 && each.rect[3] > 0 && each.opacity > 0)
      const over = mine.filter((each) => overlap(each.rect, settings.rect))
      await shot(c, "r12-settings")
      await escape(c)
      await sleep(800)
      return over.length
        ? fail(`${over.length} plugin elements over Settings (${over.slice(0, 3).map((each) => `${each.key} ${each.rect.map(Math.round)}`).join("; ")})`)
        : pass(`side panel ${panel.rect.map(Math.round)}, conversation ${conversation?.rect.map(Math.round)}, strip ${s.column.map(Math.round)}: no overlap; with Settings open the plugin draws ${mine.length ? `${mine.length} elements, none over it` : "nothing"}`)
    },
  },
  {
    id: "L1",
    title: "a long title and the side panel: fewer squares, nothing over the title",
    run: async (c) => {
      const id = (await c.api.post("/api/session", { title: "waypoints · a rather long title about the sample project, its tables and everything else that was asked", location: { directory: join(c.profile.root, "work", "sandbox") } })).id
      for (let i = 1; i <= 12; i++) {
        await c.api.post(`/api/session/${id}/prompt`, { text: `sample ${i}` })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      await open(c, id)
      await sleep(1000)
      const wide = checkPlace(await elements(c), home(c))
      await c.app.ins.action("side-toggle", "click")
      try {
        const small = await until(async () => {
          const now = await strip(c)
          return now.drawn && now.entries.length < wide.entries.length ? now : null
        }, 6000)
        expect(small, `still ${wide.entries.length} places with the side panel open`)
        await sleep(1000)
        await checkSteady(c)
        const s = checkPlace(await elements(c), home(c))
        await shot(c, "l1-long-title")
        expect(s.squares.some((entry) => entry.selected), `the message being read is not there: ${describeStrip(s)}`)
        return pass(`${describeStrip(wide)}; with the panel ${describeStrip(s)}`)
      } finally {
        await c.app.ins.action("side-toggle", "click")
        await sleep(1000)
      }
    },
  },
  {
    id: "L1b",
    title: "the header at every width: the strip stays still and over nothing",
    run: async (c) => {
      await open(c, c.sessions.long)
      await c.app.ins.action("side-toggle", "click")
      const seen = []
      let panel
      try {
        await sleep(1500)
        panel = (await elements(c)).find((each) => each.key === "side-panel")?.rect[2]
        for (let conversation = 560; conversation <= 900; conversation += 20) {
          await c.helper.order("resizeSide", { width: 1400 - conversation - 8 })
          await sleep(900)
          await checkSteady(c).catch((error) => {
            throw new Error(`${conversation} points: ${error.message}`)
          })
          const s = checkPlace(await elements(c), home(c))
          seen.push(`${conversation}: ${s.squares.length}`)
        }
      } finally {
        if (panel) await c.helper.order("resizeSide", { width: panel })
        await c.app.ins.action("side-toggle", "click")
        await sleep(1000)
      }
      return pass(`squares at each width — ${seen.join(", ")}`)
    },
  },
  {
    id: "L2",
    title: "a long draft, another plugin over the composer: the strip stays whole in the header",
    run: async (c) => {
      await open(c, c.sessions.long)
      const notes = []
      const top = async () => (await elements(c)).find((each) => each.key === "composer").rect[1]
      const empty = await top()
      const look = async (name, there) => {
        await sleep(800)
        const all = await elements(c)
        expect(await there(all), `${name}: not on screen`)
        const s = checkPlace(all, home(c))
        await shot(c, `l2-${name}`)
        notes.push(`${name}: ${s.squares.length} squares at y ${Math.round(s.column[1])}`)
      }
      await c.helper.order("above", { on: true })
      try {
        // OpenCode Desktop before 2.6.4 (contract 1.22) has no place for a plugin over the composer.
        const over = Number(c.setup.contract.split(".")[1]) >= 22
        await look(over ? "another-plugin" : "no-place-for-another-plugin", (all) => all.some((each) => each.text === "Another plugin") === over)
      } finally {
        await c.helper.order("above", { on: false })
      }
      await c.helper.order("focusComposer")
      for (let i = 0; i < 16; i++) await c.tool("input.py", "key", "ffe1", "ff0d")
      try {
        await look("long-draft", async () => (await top()) < empty - 100)
      } finally {
        await c.tool("input.py", "key", "ffe3", "61")
        await c.tool("input.py", "key", "ffff")
      }
      await look("empty-again", async () => Math.abs((await top()) - empty) < 1)
      return pass(notes.join("; "))
    },
  },
  {
    id: "L3",
    title: "the agent asks a question or a permission: the strip stays on screen",
    run: async (c) => {
      const sandbox = join(c.profile.root, "work", "sandbox")
      writeFileSync(join(sandbox, "sample.env"), "SAMPLE=1\n")
      const id = (await c.api.post("/api/session", { title: "waypoints · questions", location: { directory: sandbox } })).id
      for (let i = 1; i <= 9; i++) {
        await c.api.post(`/api/session/${id}/prompt`, { text: `sample ${i}` })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      await open(c, id)
      const notes = []
      for (const [name, words, waiting] of [["question", "please ask me 4", "Which sample?"], ["permission", "please ask permission", "Read this file?"]]) {
        await c.api.post(`/api/session/${id}/prompt`, { text: words })
        const asked = await until(async () => (await elements(c)).some((each) => each.text === waiting), 10_000)
        expect(asked, `the app did not show the ${name}`)
        await sleep(1200)
        const all = await elements(c)
        await shot(c, `l3-${name}`)
        const s = checkPlace(all, home(c))
        const card = all.find((each) => each.key === "composer")?.rect
        expect(card && !overlap(s.column, card), `the strip ${s.column} is over the ${name}'s card ${card}`)
        notes.push(`${name}: strip y ${Math.round(s.column[1])}–${Math.round(s.column[1] + s.column[3])}, card from ${Math.round(card[1])}`)
        await c.api.post(`/api/session/${id}/interrupt`, {})
        expect(await until(async () => !(await elements(c)).some((each) => each.text === waiting), 10_000), `the ${name} did not close`)
      }
      return pass(notes.join("; "))
    },
  },
  {
    id: "L4",
    title: "the window turns narrow and wide again: one strip, at the edge and back in the middle of the header",
    run: async (c) => {
      const seen = []
      // The headless window always fills its monitor: this one is turned while the app runs.
      const turning = await startCompositor(c.profile, { size: "1400x700", name: "turning" })
      const turn = (quarter) => c.profile.exec("python3", ["-I", join(c.repo, "dev/real/display.py"), "1", String(quarter)], { env: turning.env, timeout: 30_000 })
      try {
        await c.app.launch({}, { on: turning })
        await open(c, c.sessions.long)
        for (const [quarter, place] of [[0, home(c)], [1, "edge"], [0, home(c)]]) {
          await turn(quarter)
          const wide = quarter === 0
          await until(async () => {
            const all = await elements(c)
            return all.find((each) => each.key === "zoom").rect[2] > 1000 === wide && readStrip(all).place === place
          }, 10_000)
          await sleep(1500)
          const all = await elements(c)
          await shot(c, `l4-${seen.length + 1}-${place}`)
          const s = checkPlace(all, place)
          const [, , w, h] = all.find((each) => each.key === "zoom").rect
          expect(w > 1000 === wide, `the window is ${w} pt wide`)
          if (wide) {
            const [x, , width] = all.find((each) => each.key === "session-header").rect
            const off = s.column[0] + s.column[2] / 2 - (x + width / 2)
            expect(Math.abs(off) <= 1, `the strip is ${off} pt from the middle of the header`)
          }
          seen.push(`${Math.round(w)}×${Math.round(h)}: ${s.squares.length} squares, ${place}`)
        }
      } finally {
        await c.app.launch()
        await turning.stop()
      }
      return pass(seen.join("; "))
    },
  },
  {
    id: "L5",
    title: "tabs down the left side, with and without the side panel: the strip stays in the header",
    run: async (c) => {
      const seen = []
      await c.app.launch({}, { args: ["--tab-layout", "vertical"] })
      try {
        await open(c, c.sessions.long)
        for (const panel of [false, true]) {
          // The app restores the panel as it last saved it, which a step just before may have left open.
          const isOpen = (all) => all.some((each) => each.key === "side-panel" && each.opacity > 0.5 && each.rect[2] > 100)
          await sleep(1000)
          if (isOpen(await elements(c)) !== panel) await c.app.ins.action("side-toggle", "click")
          // Wide enough to leave the header short of room: there the strip once grew and shrank for ever.
          if (panel) await c.helper.order("resizeSide", { width: 686 })
          await sleep(1500)
          const all = await elements(c)
          const open = isOpen(all)
          expect(open === panel, `the side panel is ${open ? "open" : "closed"}`)
          const conversation = all.find((each) => each.key === `scroll-${c.sessions.long}`)?.rect
          expect(conversation?.[0] > 150, `no tabs on the left: the conversation starts at ${conversation?.[0]}`)
          const s = checkPlace(all, home(c))
          await checkSteady(c)
          await shot(c, `l5-tabs${panel ? "-panel" : ""}`)
          seen.push(`${panel ? "with" : "without"} the panel at x ${Math.round(s.column[0])}`)
          if (panel) await c.app.ins.action("side-toggle", "click")
        }
      } finally {
        await c.app.launch()
      }
      return pass(seen.join("; "))
    },
  },
  {
    id: "L6",
    title: "a terminal in the pane at the bottom: the strip stays whole in the header",
    run: async (c) => {
      const place = async (where) => {
        expect(await openSettings(c), "Settings did not open")
        await c.app.ins.action("settings-nav-general", "click")
        await until(async () => (await elements(c)).find((each) => each.key === `placement-${where}`), 5000)
        await c.app.ins.action(`placement-${where}`, "click")
        await sleep(500)
        await escape(c)
        await sleep(1000)
      }
      // Not the long session: an earlier step leaves a terminal in its side panel, and the app keeps it there.
      await open(c, c.sessions.days)
      await place("bottom")
      try {
        await c.helper.order("command", { id: "terminal.toggle" })
        const pane = await until(async () => (await elements(c)).find((each) => each.key === "bottom-dock" && each.rect[3] > 100), 10_000)
        expect(pane, "no pane at the bottom")
        await sleep(1500)
        const all = await elements(c)
        await shot(c, "l6-terminal")
        const s = checkPlace(all, home(c))
        return pass(`pane from ${Math.round(all.find((each) => each.key === "bottom-dock").rect[1])}; strip y ${Math.round(s.column[1])}–${Math.round(s.column[1] + s.column[3])}, ${s.squares.length} squares`)
      } finally {
        await c.helper.order("command", { id: "terminal.toggle" })
        await place("side")
      }
    },
  },
  {
    id: "L6b",
    title: "the side panel opens and closes: the strip goes back to the middle of the header",
    run: async (c) => {
      await open(c, c.sessions.days)
      const panel = async (wanted) => {
        const isOpen = (all) => all.some((each) => each.key === "side-panel" && each.opacity > 0.5 && each.rect[2] > 100)
        if (isOpen(await elements(c)) !== wanted) await c.app.ins.action("side-toggle", "click")
        // Until it stops moving, and what the strip waits after that.
        await sleep(1500)
        const all = await elements(c)
        expect(isOpen(all) === wanted, `the side panel is not ${wanted ? "open" : "closed"}`)
        const header = all.find((each) => each.key === "session-header")?.rect
        const { column } = checkPlace(all, home(c))
        return { off: Math.round(column[0] + column[2] / 2 - (header[0] + header[2] / 2)), wide: Math.round(header[2]) }
      }
      const seen = []
      try {
        const before = await panel(false)
        expect(Math.abs(before.off) <= 1, `with the panel closed the strip is ${before.off} points off the middle`)
        for (const width of [800, 926]) {
          await panel(true)
          await c.helper.order("resizeSide", { width })
          const narrow = await panel(true)
          const after = await panel(false)
          await shot(c, `l6b-closed-${width}`)
          expect(Math.abs(after.off) <= 1, `after a panel of ${width} the strip is ${after.off} points off the middle`)
          seen.push(`panel ${width}: header ${narrow.wide}, then ${after.wide} with the strip in its middle`)
        }
        await checkSteady(c)
      } finally {
        await panel(false).catch(() => {})
      }
      return pass(seen.join("; "))
    },
  },
  {
    id: "L7",
    title: "a real mouse resting on a gap and clicking on: the gap stays put, and at the end the squares close up and the clicks do nothing",
    run: async (c) => {
      // Thirty messages with a compaction and a change of day: some pages have a line and others none.
      const sid = c.sessions.days
      await open(c, sid)
      await c.helper.order("scroll", { sessionId: sid, messageId: (await list(c, sid)).users.at(-1) })
      await sleep(2000)
      const report = []
      for (const [id, from] of [["head", 2], ["tail", 29]]) {
        const s = await strip(c)
        const gap = s.entries.find((entry) => entry.key === `gap:${id}`)
        expect(gap, `no ${id} gap: ${describeStrip(s)}`)
        const read = await reading(c, sid)
        let over = false
        const pages = new Map()
        const axis = s.place === "header" ? 0 : 1
        const clicking = c.tool("input.py", "clicks", ...center(gap), 7, 1.1).finally(() => (over = true))
        while (!over) {
          const now = await strip(c)
          pages.set(describeStrip(now), now)
          await sleep(60)
        }
        await clicking
        await sleep(800)
        const last = await strip(c)
        pages.set(describeStrip(last), last)
        for (const [text, now] of pages) {
          // On the last page a message has the gap's place.
          const place = now.entries.find((entry) => entry.key === `gap:${id}`) ?? square(now, from)
          expect(place && Math.abs(place.rect[axis] - gap.rect[axis]) < 1, `the ${id} gap was at ${gap.rect[axis]} and is at ${place?.rect[axis]}: ${text}`)
        }
        // The pointer went away with the clicks: the page stays, with every click over and nothing jumped to.
        expect(square(last, from), `the last page does not reach ${from}: ${describeStrip(last)}`)
        last.entries.forEach((entry, index) => {
          const before = last.entries[index - 1]
          expect(!before || entry.rect[axis] - before.rect[axis] - before.rect[axis + 2] < (axis ? 5 : 11), `a hole before ${entry.number ?? entry.kind}: ${describeStrip(last)}`)
        })
        expect((await reading(c, sid)) === read, `the clicks moved the conversation from ${read} to ${await reading(c, sid)}`)
        await shot(c, `l7-${id}`)
        // A click after a pause is for the message there. (29 cannot come to the top: it is near the end.)
        if (id === "head") await c.tool("input.py", "click", ...center(square(last, from)))
        expect(id === "tail" || await until(async () => (await reading(c, sid)) === from, 8000), `a click on ${from} did not go there: the app reads ${await reading(c, sid)}`)
        report.push(`${id}: ${pages.size} pages at ${Math.round(gap.rect[axis])}`)
      }
      await c.tool("input.py", "scroll", 700, 400, -10)
      const back = await until(async () => {
        const now = await strip(c)
        return now.squares.some((entry) => entry.selected) ? now : null
      }, 5000)
      expect(back, `the strip does not follow the reader again: ${describeStrip(await strip(c))}`)
      return pass(report.join("; "))
    },
  },
  {
    id: "R13",
    title: "the toggle command and both switches",
    run: async (c) => {
      const sid = c.sessions.long
      await open(c, sid)
      const notes = []
      expect((await c.helper.order("command", { id: "opencode-waypoints.toggle" })) === true, "toggle did not run")
      expect(await until(async () => !(await strip(c)).drawn, 4000), "the strip stayed after toggle")
      await c.helper.order("command", { id: "opencode-waypoints.toggle" })
      expect(await until(async () => (await strip(c)).drawn, 4000), "the strip did not come back after toggle")
      notes.push("toggle hid and showed the strip")
      // Settings › Waypoints, as a user gets there.
      await openSettings(c)
      let all = await elements(c)
      const navs = all.filter((each) => (each.key ?? "").startsWith("settings-nav-") && each.role === "tab").sort((a, b) => a.rect[1] - b.rect[1])
      const tab = navs.find((each) => each.key === "settings-nav-opencode-waypoints.waypoints")
      expect(tab, "no Waypoints page in Settings")
      await c.app.ins.action(tab.key, "click")
      await sleep(1000)
      all = await elements(c)
      const switches = all.filter((each) => each.role === "switch" && each.path.includes("settings"))
      const titles = all.filter((each) => each.key === "title" && each.rect[0] > 470).map((each) => each.text)
      const heading = all.filter((each) => typeof each.text === "string" && each.text.trim() && each.rect[0] > 470 && each.rect[1] < 200 && each.rect[1] > 50).sort((x, y) => x.rect[1] - y.rect[1]).map((each) => each.text)
      const at = navs.indexOf(tab)
      c.r18en = { nav: navs.map((each) => each.label), before: navs[at - 1]?.label, after: navs[at + 1]?.label, heading, titles, switches: switches.map((each) => each.label) }
      await shot(c, "r13-settings-page")
      expect(switches.length === 2, `${switches.length} switches on the page: ${JSON.stringify(c.r18en)}`)
      // The strip switch off: no strip once Settings closes; on again. Each click reads the switch
      // again: the page moves sideways (17 pt) after the first change.
      const [stripSwitch, numbersSwitch] = switches.sort((a, b) => a.rect[1] - b.rect[1])
      const flip = async (name) => {
        const now = (await elements(c)).find((each) => each.role === "switch" && each.path.endsWith(`/control/${name}`))
        expect(now, `no "${name}" switch on the page`)
        await pointer(c, "click", now.rect)
        await sleep(500)
      }
      const page = async () => {
        await openSettings(c)
        await c.app.ins.action("settings-nav-opencode-waypoints.waypoints", "click")
        await until(async () => (await elements(c)).find((each) => each.role === "switch" && each.path.endsWith("/control/strip")), 5000)
        await sleep(300)
      }
      await flip("strip")
      await escape(c)
      const hidden = await until(async () => !(await strip(c)).drawn, 4000)
      await page()
      await flip("strip")
      await flip("numbers")
      await escape(c)
      const back = await until(async () => (await strip(c)).drawn, 4000)
      const noFooters = await until(async () => readFooters(await elements(c)).length === 0, 4000)
      await page()
      await flip("numbers")
      await escape(c)
      const footers = await until(async () => readFooters(await elements(c)).length > 0, 4000)
      expect(hidden, "the strip switch did not hide the strip")
      expect(back, "the strip switch did not bring the strip back")
      expect(noFooters, "the numbers switch did not hide the footers")
      expect(footers, "the numbers switch did not bring the footers back")
      notes.push(`"${stripSwitch.label}" hid and showed the strip; "${numbersSwitch.label}" hid and showed "↑ #n"`)
      void sid
      return pass(notes.join("; "))
    },
  },
  {
    id: "R18",
    title: "where Settings shows Waypoints (English)",
    run: (c) => {
      if (!c.r18en) return skip("R13 did not reach the page")
      const r = c.r18en
      return pass(`Settings (gear, Ctrl+,) › left column "${r.before}" / [Waypoints] / "${r.after}"; first line of the page: ${r.heading.join(" | ")}; rows: ${r.titles.join(" | ")}; switches: ${r.switches.join(" | ")}`)
    },
  },
  {
    id: "R20",
    title: "scrolling 230 messages for 5 s stays smooth (and 3000 with --big)",
    run: async (c) => {
      // A warm-up pass (up, then down) loads the history first: each measured pass then does the
      // same work, strip on or off. Each mode: 5 s up, 5 s down, from the end.
      const measure = async (sid, label) => {
        await open(c, sid)
        const all = await elements(c)
        const area = all.find((each) => each.key === `scroll-${sid}`)
        expect(area, "no conversation scroll area")
        const at = [Math.round(area.rect[0] + area.rect[2] / 2), Math.round(area.rect[1] + area.rect[3] / 2 + 32)]
        const pass5 = async (steps) => {
          await c.helper.order("activeRate")
          const frames = c.helper.order("frames", { seconds: 5 }, { timeout: 20_000 })
          const [result] = await Promise.all([frames, c.tool("input.py", "scroll", ...at, steps)])
          return { ...result, activeChanges: (await c.helper.order("activeRate")).changes }
        }
        await pass5(-150)
        await pass5(150)
        const perfBefore = await c.helper.order("perf").catch(() => null)
        const runs = {}
        for (const mode of ["on", "off"]) {
          if (mode === "off") {
            await c.helper.order("command", { id: "opencode-waypoints.toggle" })
            await until(async () => !(await strip(c)).drawn, 3000)
          }
          const up = await pass5(-150)
          const down = await pass5(150)
          const metrics = await c.helper.order("metrics").catch(() => null)
          runs[mode] = { up, down, renderUs: metrics?.renderUs ?? null }
          if (mode === "off") await c.helper.order("command", { id: "opencode-waypoints.toggle" })
        }
        const perf = await c.helper.order("perf").catch(() => null)
        const fmt1 = (r) => `${r.frames} fr, p50 ${r.p50}, p95 ${r.p95}, p99 ${r.p99}, max ${r.max} ms, >33 ms ${r.over33}, >50 ms ${r.over50}, active changes ${r.activeChanges}`
        const fmt = (r) => `up ${fmt1(r.up)}; down ${fmt1(r.down)}${r.renderUs !== null ? `; last render ${r.renderUs} µs` : ""}`
        return { label, runs, perf: { before: perfBefore, after: perf }, text: `${label}: strip on [${fmt(runs.on)}] | strip off [${fmt(runs.off)}]` }
      }
      const results = [await measure(c.sessions.long, "230")]
      if (c.sessions.big) results.push(await measure(c.sessions.big, "3000"))
      c.r20 = results
      // Clearly slower: a p95 8 ms above, or more than 5 more frames over 33 ms, in either direction.
      const worse = results.filter((r) => ["up", "down"].some((d) => r.runs.on[d].p95 > r.runs.off[d].p95 + 8 || r.runs.on[d].over33 > r.runs.off[d].over33 + 5))
      const observed = results.some((r) => r.perf.after?.window?.observed || r.runs.on.renderUs !== null)
      const text =
        results.map((r) => r.text).join(" ‖ ") +
        (c.sessions.big ? "" : " ‖ 3000: not seeded (run with --big)") +
        (observed ? "" : " ‖ time per render: not given by the app (Diagnostics.Metrics renderUs null, PerfSummary not observing)")
      return worse.length ? fail(`strip on is clearly slower: ${text}`) : pass(text)
    },
  },
  {
    id: "R6",
    title: "the compaction line between 6 and 7",
    run: async (c) => {
      const s = await open(c, c.sessions.compacted)
      const settled = (await until(async () => {
        const now = await strip(c)
        return square(now, 6) && square(now, 7) ? now : null
      }, 5000)) ?? (await bring(c, 6))
      const six = square(settled, 6)
      const seven = square(settled, 7)
      expect(six && seven, `6 and 7 not both shown: ${describeStrip(settled)}`)
      // The entries are in the strip's own order, down or along.
      const line = settled.entries.slice(settled.entries.indexOf(six), settled.entries.indexOf(seven)).find((entry) => entry.kind === "compaction")
      expect(line, `no compaction line between 6 and 7: ${describeStrip(settled)}`)
      expect(/compacted/i.test(line.help ?? ""), `its help: ${line.help}`)
      void s
      return pass(`${describeStrip(settled)} · line ${line.rect.map(Math.round)} (bar ${line.bars}), help "${line.help}"`)
    },
  },
  {
    id: "R15",
    title: "the message menu: number and colour rows on a question; on a reply, colour rows that mark its question",
    run: async (c) => {
      const sid = c.sessions.compacted
      await open(c, sid)
      const numbers = await list(c, sid)
      const eleven = numbers.users[10]
      const reply = [...numbers.answerOf.entries()].find(([, n]) => n === 11)?.[0]
      let menu = await messageMenu(c, `u-${eleven}`)
      const rows = markRows(menu)
      expect(menu.number?.text === "Message #11", `number row: ${menu.number?.text}`)
      expect(rows.length === 5 && rows.every((row) => !row.disabled), `colour rows: ${JSON.stringify(rows)}`)
      await shot(c, "r15-message-menu")
      await escape(c)
      await sleep(400)
      // A reply: the colours, which mark the question it answers, and no number.
      const replyMenuOf = async () => {
        const replyEl = (await elements(c)).find((each) => (each.key ?? "").startsWith(`t-${reply}`))
        expect(replyEl, "the reply is not on screen")
        await pointer(c, "rclick", replyEl.rect)
        const opened = await until(async () => readMenu(await elements(c)), 5000)
        expect(opened, "no menu on a reply")
        return opened
      }
      const replyMenu = await replyMenuOf()
      await shot(c, "r15-reply-menu")
      const replyRows = markRows(replyMenu)
      expect(!replyMenu.number && replyRows.length === 5 && replyRows.every((row) => !row.disabled), `reply menu: number ${replyMenu.number?.text}, rows ${JSON.stringify(replyRows)}`)
      expect(!replyMenu.rows.some((row) => /opencode-waypoints\.reuse/.test(row.key ?? "")), "Use again on a reply")
      await c.app.ins.action("popup-item-plugin-msg:opencode-waypoints.mark.blue", "click")
      expect(await until(async () => square(await strip(c), 11)?.fill === MARK.blue, 5000), "Mark blue on the reply did not turn square 11 blue")
      await sleep(400)
      const replyAfter = markRows(await replyMenuOf())
      expect(replyAfter.find((row) => /mark\.blue$/.test(row.key))?.disabled && replyAfter.some((row) => /unmark$/.test(row.key)), `reply menu once marked: ${JSON.stringify(replyAfter)}`)
      await escape(c)
      await sleep(400)
      const replyNote = "reply: 5 colour rows, no number; Mark blue on it turned 11 blue"
      // Pick green; the menu then shows green disabled and "Remove mark".
      menu = await messageMenu(c, `u-${eleven}`)
      await c.app.ins.action("popup-item-plugin-msg:opencode-waypoints.mark.green", "click")
      const green = await until(async () => {
        const now = await strip(c)
        return square(now, 11)?.fill === MARK.green ? square(now, 11) : null
      }, 5000)
      expect(green, "picking Mark green did not turn square 11 green")
      menu = await messageMenu(c, `u-${eleven}`)
      const after = markRows(menu)
      const greenRow = after.find((row) => /mark\.green$/.test(row.key))
      const unmark = after.find((row) => /unmark$/.test(row.key))
      await shot(c, "r15-message-menu-marked")
      await escape(c)
      expect(greenRow?.disabled && greenRow.opacity < 1, `green row: ${JSON.stringify(greenRow)}`)
      expect(unmark && !unmark.disabled, "no Remove mark row")
      // A name of its own, for R8: it must go with the mark.
      await nameMark(c, 11, "Sample name")
      // The app writes its stores a moment later.
      const stored = await until(async () => Object.keys((await storedMarks(c, "names"))?.sessions ?? {}).some((key) => key.endsWith(sid)), 8000)
      expect(stored, "the name of 11's mark is not stored")
      return pass(`question: "${menu.number?.text}" + Mark red/orange/green/blue/purple; ${replyNote}; Mark green turned 11 green (ink ${green.ink}); then "Mark green" disabled (opacity ${greenRow.opacity}) and "Remove mark" shown`)
    },
  },
  {
    id: "N2",
    title: "a reply in two steps: the menu of either step marks the question it answers",
    run: async (c) => {
      const sandbox = join(c.profile.root, "work", "sandbox")
      const id = (await c.api.post("/api/session", { title: "waypoints · two steps", location: { directory: sandbox } })).id
      for (const text of ["a first sample question", "answer in two steps please"]) {
        await c.api.post(`/api/session/${id}/prompt`, { text })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      const numbers = await list(c, id)
      const steps = [...numbers.answerOf.entries()].filter(([, n]) => n === 2).map(([reply]) => reply)
      expect(steps.length === 2, `the reply to 2 has ${steps.length} messages: ${numbers.all.map((m) => m.type).join(" ")}`)
      await open(c, id)
      await settled(c, id)
      const notes = []
      for (const [index, text] of ["First step.", "ok"].entries()) {
        const at = (await elements(c)).filter((each) => each.text === text && each.rect[2] > 0).at(-1)
        expect(at, `step ${index + 1} is not on screen`)
        await pointer(c, "rclick", at.rect)
        const menu = await until(async () => readMenu(await elements(c)), 5000)
        await shot(c, `n2-step-${index + 1}`)
        const rows = menu ? markRows(menu) : []
        const color = ["blue", "purple"][index]
        const row = rows.find((each) => each.key.endsWith(`mark.${color}`))
        expect(row && !row.disabled, `step ${index + 1}: ${menu ? `rows ${JSON.stringify(menu.rows.map((each) => each.key))}` : "no menu"}`)
        await c.app.ins.action(row.key, "click")
        expect(await until(async () => square(await strip(c), 2)?.fill === MARK[color], 5000), `step ${index + 1}: square 2 did not turn ${color}: ${describeStrip(await strip(c))}`)
        notes.push(`step ${index + 1} → 2 ${color}`)
        await sleep(400)
      }
      expect(!colorOf(square(await strip(c), 1)?.fill), "square 1 was marked too")
      return pass(notes.join("; "))
    },
  },
  {
    id: "R14",
    title: "\"↑ #n\" under replies, with the number of the question they answer",
    run: async (c) => {
      const sid = c.sessions.compacted
      await open(c, sid)
      await sleep(1000)
      const numbers = await list(c, sid)
      const footers = readFooters(await elements(c)).filter((f) => f.sessionId === sid)
      expect(footers.length > 0, "no footer drawn")
      const wrong = footers.filter((f) => numbers.answerOf.get(f.messageId) !== f.number)
      const slotIds = c.helper.events("slot").filter((line) => line.slot === "footer" && line.sessionId === sid).map((line) => line.messageId)
      const types = [...new Set(slotIds.map((id) => numbers.all.find((m) => m.id === id)?.type ?? "unknown"))]
      expect(!wrong.length, `wrong footers: ${wrong.map((f) => `${f.messageId} shows ${f.number}, answers ${numbers.answerOf.get(f.messageId)}`).join("; ")}`)
      expect(types.length === 1 && types[0] === "assistant", `footer props.messageId types: ${types}`)
      return pass(`${footers.length} footers (${footers.map((f) => f.text).join(", ")}) match the question each reply answers; footer props.messageId is the reply's own id (type ${types})`)
    },
  },
  {
    id: "R7",
    title: "revert to 10 shows 9 squares; redo shows 12",
    run: async (c) => {
      const sid = c.sessions.compacted
      const numbers = await list(c, sid)
      const max = (s) => Math.max(0, ...s.squares.map((e) => e.number), ...s.entries.filter((e) => e.kind === "gap").map((e) => e.to))
      await c.api.post(`/api/session/${sid}/revert/stage`, { messageID: numbers.users[9] })
      const reverted = await until(async () => {
        const s = await strip(c)
        return s.drawn && max(s) === 9 ? s : null
      }, 8000)
      expect(reverted, `after revert: ${describeStrip(await strip(c))}`)
      await c.api.del(`/api/session/${sid}/revert`)
      const redone = await until(async () => {
        const s = await strip(c)
        return s.drawn && max(s) === 12 ? s : null
      }, 8000)
      expect(redone, `after redo: ${describeStrip(await strip(c))}`)
      return pass(`revert: ${describeStrip(reverted)} · redo: ${describeStrip(redone)}`)
    },
  },
  {
    id: "R8",
    title: "revert to 10 and send: the new message is 10, and 11's mark and its name are gone",
    run: async (c) => {
      const sid = c.sessions.compacted
      let numbers = await list(c, sid)
      let s = await strip(c)
      expect(square(s, 11)?.fill === MARK.green, `11 is not marked green before (R15): ${describeStrip(s)}`)
      await c.api.post(`/api/session/${sid}/revert/stage`, { messageID: numbers.users[9] })
      await until(async () => !square(await strip(c), 11), 8000)
      await c.api.post(`/api/session/${sid}/prompt`, { text: "after the revert" })
      await c.api.post(`/api/experimental/session/${sid}/wait`)
      numbers = await list(c, sid)
      expect(numbers.users.length === 10, `${numbers.users.length} user messages after the send`)
      const done = await until(async () => {
        const now = await strip(c)
        return square(now, 10)?.id === numbers.users[9] && !square(now, 11) ? now : null
      }, 8000)
      expect(done, `strip: ${describeStrip(await strip(c))}`)
      const marked = done.squares.filter((e) => colorOf(e.fill))
      expect(!marked.length && !done.star.on, `marks left: ${describeStrip(done)}; ★ ${done.star.on}`)
      const names = await until(async () => {
        const stored = await storedMarks(c, "names")
        return Object.keys(stored?.sessions ?? {}).some((key) => key.endsWith(sid)) ? null : { stored }
      }, 8000)
      expect(names, "the name of 11's mark is still stored")
      return pass(`${describeStrip(done)}; no mark, no name and no ★ left`)
    },
  },
  {
    id: "R9",
    title: "a queued prompt shows as a quiet square, then gets its number",
    run: async (c) => {
      const sid = c.sessions.short
      await open(c, sid)
      const mock = `http://127.0.0.1:${c.profile.ports.mock}/delay`
      await fetch(mock, { method: "POST", body: "6000" })
      try {
        await c.api.post(`/api/session/${sid}/prompt`, { text: "slow one" })
        await sleep(800)
        await c.api.post(`/api/session/${sid}/prompt`, { text: "queued one", delivery: "queue" })
        const pending = await until(async () => {
          const s = await strip(c)
          return s.entries.find((e) => e.kind === "pending") ? s : null
        }, 6000)
        if (pending) await shot(c, "r9-queued")
        await c.api.post(`/api/experimental/session/${sid}/wait`)
        const done = await until(async () => {
          const s = await strip(c)
          return square(s, 5) && !s.entries.some((e) => e.kind === "pending") ? s : null
        }, 15_000)
        expect(pending, `no pending square while queued: ${describeStrip(await strip(c))}`)
        expect(done, `after delivery: ${describeStrip(await strip(c))}`)
        const p = pending.entries.find((e) => e.kind === "pending")
        return pass(`while queued: ${describeStrip(pending)} (help "${p.help}", opacity ${p.opacity}); delivered: ${describeStrip(done)}`)
      } finally {
        await fetch(mock, { method: "POST", body: "0" })
      }
    },
  },
  {
    id: "R19c",
    title: "a running compaction is drawn dimmed",
    run: async (c) => {
      const sid = c.sessions.short
      await open(c, sid)
      const mock = `http://127.0.0.1:${c.profile.ports.mock}/delay`
      await fetch(mock, { method: "POST", body: "8000" })
      try {
        await c.api.post(`/api/session/${sid}/compact`, {})
        const running = await until(async () => {
          const s = await strip(c)
          return s.entries.find((e) => e.kind === "compaction" && e.opacity < 1) ? s : null
        }, 7000)
        if (running) await shot(c, "r19-running-compaction")
        await c.api.post(`/api/experimental/session/${sid}/wait`)
        const done = await until(async () => {
          const s = await strip(c)
          return s.entries.find((e) => e.kind === "compaction" && e.opacity === 1) ? s : null
        }, 15_000)
        expect(running, `no dimmed compaction line while it ran: ${describeStrip(await strip(c))}`)
        const line = running.entries.find((e) => e.kind === "compaction")
        return pass(`running: opacity ${line.opacity}, help "${line.help}"; finished: ${done ? `opacity 1, help "${done.entries.find((e) => e.kind === "compaction").help}"` : "not seen"}`)
      } finally {
        await fetch(mock, { method: "POST", body: "0" })
      }
    },
  },
  {
    id: "R10",
    title: "switching sessions fast never shows the other session's squares",
    run: async (c) => {
      const a = c.sessions.long
      const b = c.sessions.compacted
      const ids = { [a]: new Set((await list(c, a)).all.map((m) => m.id)), [b]: new Set((await list(c, b)).all.map((m) => m.id)) }
      let samples = 0
      let drawnSamples = 0
      const bad = []
      let switching = true
      const sampler = (async () => {
        while (switching) {
          const all = await elements(c)
          // The conversation on screen: the stage of a, or of b, that has a size and is not faded out.
          const stages = all.filter((each) => (each.key ?? "").startsWith("timeline-stage-") && each.rect[2] > 0 && each.rect[3] > 0 && each.layerOpacity > 0.5)
          const shown = stages.map((each) => each.key.slice("timeline-stage-".length)).find((id) => id === a || id === b)
          const s = readStrip(all)
          samples++
          if (s.drawn && shown) {
            drawnSamples++
            const own = ids[shown]
            const strangers = s.squares.filter((e) => !own || !own.has(e.id))
            if (strangers.length) bad.push(`shown ${shown}: squares ${strangers.map((e) => e.number).join(",")}`)
          }
          const footers = shown ? readFooters(all).filter((f) => (f.sessionId === a || f.sessionId === b) && (f.sessionId !== shown || !ids[shown]?.has(f.messageId))) : []
          if (footers.length) bad.push(`shown ${shown}: footers ${footers.map((f) => f.text).join(",")}`)
        }
      })()
      for (let i = 0; i < 10; i++) {
        await c.helper.order("open", { sessionId: i % 2 ? a : b })
        await sleep(120 + (i % 3) * 80)
      }
      await c.helper.order("open", { sessionId: a })
      await sleep(2500)
      switching = false
      await sampler
      const last = await strip(c)
      expect(!bad.length, bad.slice(0, 3).join("; "))
      expect(last.drawn && last.squares.every((e) => ids[a].has(e.id)), `after settling: ${describeStrip(last)}`)
      return pass(`11 switches; ${samples} tree samples, ${drawnSamples} with a strip: none showed the other session's squares or footers; settled on the right session`)
    },
  },
  {
    id: "R10b",
    title: "native previews: move from an attachment to the next question and right-click",
    run: async (c) => {
      const sid = c.sessions.attachments
      const s = await open(c, sid)
      const first = square(s, 1)
      const numbers = await list(c, sid)
      const message = numbers.all.find((m) => m.id === numbers.users[0])
      const shape = { keys: Object.keys(message).sort(), files: Array.isArray(message.files) ? `${message.files.length} × {${Object.keys(message.files[0] ?? {}).sort()}}` : typeof message.files, metadata: message.metadata ? Object.keys(message.metadata).sort() : null, textLength: typeof message.text === "string" ? message.text.length : null }
      c.r21 = shape
      await settled(c, sid)
      const second = square(s, 2)
      const before = await elements(c)
      const hovering = c.tool("input.py", "hover-menu", ...center(first), ...center(second), 2)
      try {
        await checkPreview(c, before, first, "1 attachment", "ok")
        await checkPreview(c, before, second, "second message, with text", "ok")
        const menu = await until(async () => readMenu(await elements(c)), 4000)
        expect(menu?.rows.some((row) => row.key === "popup-item-number" && row.label === "Message #2"), `right-click missed square 2 (menu: ${menu ? menu.rows.map((row) => `${row.key} "${row.label}"`).join(", ") || "no rows" : "none"})`)
        expect(await until(async () => !headers(await elements(c)).length, 2000), "preview stayed open over the menu")
      } finally {
        await hovering
        if (readMenu(await elements(c))) await escape(c)
        // A popup can capture all motion. Move over the window after it closes.
        await until(async () => !readMenu(await elements(c)), 2000)
        await c.tool("input.py", "move", 700, 300)
      }
      expect(await until(async () => !headers(await elements(c)).length, 2000), "preview stayed open on leave")
      return pass(`two previews; message keys [${shape.keys}], files ${shape.files}, metadata ${JSON.stringify(shape.metadata)}, text length ${shape.textLength}`)
    },
  },
  {
    id: "R10c",
    title: "a card or a line's text closed with Escape or a click, or left by changing session, opens again",
    run: async (c) => {
      const sid = c.sessions.compacted
      await open(c, sid)
      await settled(c, sid)
      // The pointer rests in a corner of the square: on its number the app opens cards by another way.
      const cardOf = async (number, during) => {
        const [x, y] = square(await strip(c), number).rect
        let over = false
        const resting = c.tool("input.py", "hover", Math.round(x + 3), Math.round(y + 3 + 32), 2.5).finally(() => (over = true))
        const shown = await until(async () => over || headers(await elements(c)).some((each) => each.text === `You · #${number}`), 4000, 60)
        const seen = shown === true && !over
        if (seen) await during?.()
        await resting
        await sleep(400)
        return seen
      }
      const press = () => c.app.ins.key("Escape")
      const numbers = (await strip(c)).squares.slice(-4).map((each) => each.number)
      expect(await cardOf(numbers[0], press), `no card for ${numbers[0]}`)
      expect(await cardOf(numbers[0]), `no card for ${numbers[0]} after Escape closed it`)
      expect(await cardOf(numbers[1]), `no card for ${numbers[1]}`)
      await press()
      await sleep(400)
      expect(await cardOf(numbers[1]), `no card for ${numbers[1]} after a later Escape`)
      expect(await cardOf(numbers[2]), `no card for ${numbers[2]}`)
      await open(c, c.sessions.short)
      await open(c, sid)
      await settled(c, sid)
      expect(await cardOf(numbers[2]), `no card for ${numbers[2]} after changing session and back`)
      expect(await cardOf(numbers[3], () => c.helper.order("open", { sessionId: c.sessions.short })), `no card for ${numbers[3]}`)
      await open(c, sid)
      await settled(c, sid)
      expect(await cardOf(numbers[3]), `no card for ${numbers[3]} after the session changed under it`)
      // The compaction line: at once, and again after Escape and after a click on it.
      const line = (await strip(c)).entries.find((each) => each.kind === "compaction")
      expect(line, "no compaction line")
      const lineText = async (args, during) => {
        const [x, y] = center(line)
        let over = false
        let first
        const started = Date.now()
        const resting = c.tool("input.py", args[0], x, y, ...args.slice(1)).finally(() => (over = true))
        while (!over && !first) {
          if ((await elements(c)).some((each) => each.text === line.label)) first = Date.now() - started
          else await sleep(40)
        }
        if (first) await during?.()
        await resting
        await sleep(400)
        return first
      }
      const times = []
      for (const [what, args, during] of [["first", ["hover", 1.5], press], ["after Escape", ["clicks", 1, 1.5]], ["after a click", ["hover", 1.5]]]) {
        const ms = await lineText(args, during)
        expect(ms, `the compaction line shows no text ${what}`)
        times.push(ms)
      }
      return pass(`line "${line.label}" shown after ${times.join(", ")} ms, with the mouse's own start; squares ${numbers.join(", ")}: after Escape on the card, a later Escape, a change of session, and one with the card open`)
    },
  },
  {
    id: "R11",
    title: "a subagent's session: no strip, no footer, no number in the menu",
    run: async (c) => {
      const sid = c.sessions.child
      const s = await open(c, sid, { drawn: false })
      const all = await elements(c)
      const footers = readFooters(all)
      const numbers = await list(c, sid)
      const user = numbers.users.find((id) => all.some((each) => each.key === `u-${id}`))
      let menuNote = "no user message of the child on screen"
      if (user) {
        const menu = await messageMenu(c, `u-${user}`).catch((error) => error)
        if (menu instanceof Error) {
          // The same right click on the parent's message, to tell "no menu here" from a click that missed.
          await open(c, c.sessions.parent, { drawn: false })
          const parent = await list(c, c.sessions.parent)
          const visible = parent.users.findLast((id) => true)
          const control = await messageMenu(c, `u-${visible}`).catch((error) => error)
          if (!(control instanceof Error)) await escape(c)
          expect(!(control instanceof Error), `no menu on the child's message, and none on the parent's either: ${control.message}`)
          menuNote = `the app opens no message menu in a subagent's session (${menu.message}); the same right click on the parent's message opens one${control.number ? ` with "${control.number.text}"` : ""}`
        } else {
          menuNote = `menu: ${menu.number ? `number "${menu.number.text}"` : "no number"}, ${markRows(menu).length} colour rows`
          await escape(c)
          expect(!menu.number, menuNote)
        }
      }
      expect(!s.drawn, `strip drawn: ${describeStrip(s)}`)
      expect(!footers.length, `footers: ${footers.map((f) => f.text)}`)
      return pass(`no strip, no footer; ${menuNote}`)
    },
  },
  {
    id: "D1",
    title: "two days: a day line between 15 and 16",
    run: async (c) => {
      const sid = c.sessions.days
      await open(c, sid)
      const first = await strip(c)
      c.d2 = first
      await bring(c, 15)
      let s = await strip(c)
      if (!square(s, 16)) s = await bring(c, 16)
      const a = square(s, 15)
      const b = square(s, 16)
      expect(a && b, `15 and 16 not both shown: ${describeStrip(s)}`)
      const day = s.entries.slice(s.entries.indexOf(a), s.entries.indexOf(b)).find((e) => e.kind === "day")
      expect(day, `no day line between 15 and 16: ${describeStrip(s)}`)
      const others = s.entries.filter((e) => e.kind === "day" && e !== day)
      await shot(c, "d1-day-line-light")
      return pass(`${describeStrip(s)} · day line help "${day.help}", ${day.dotted} dots; other day lines: ${others.length} (TZ ${c.tz})`)
    },
  },
  {
    id: "D2",
    title: "two days: a gap's help gives its dates",
    run: async (c) => {
      const s = c.d2
      expect(s?.drawn, "D1 did not draw the strip")
      const gaps = s.entries.filter((e) => e.kind === "gap")
      const dated = gaps.filter((e) => / · /.test(e.help ?? "") && /(today|yesterday|[A-Z][a-z]{2} \d+)/.test(e.help))
      expect(dated.length, `gaps: ${gaps.map((e) => JSON.stringify(e.help)).join("; ")}`)
      const g = dated[0]
      return pass(`gap ${g.from}–${g.to}: "${g.help}"; draws ${g.dotted} dotted-line dots and ${g.bars} compaction bar(s)`)
    },
  },
  {
    id: "T1",
    title: "the footer under a reply gives its question's time: the time today, day and time another day",
    run: async (c) => {
      // The days session: 1–15 the day before (the time zone's midnight fell between 15 and 16), 16–30 today.
      const sid = c.sessions.days
      await open(c, sid)
      await c.helper.order("scroll", { sessionId: sid, messageId: (await list(c, sid)).users.at(-1) })
      await sleep(1500)
      const wrong = (footers) => footers.filter((f) => f.number !== f.question || f.text !== f.expected)
      const today = await until(async () => {
        const footers = (await footersWithTimes(c, sid)).filter((f) => f.question >= 16)
        return footers.length && !wrong(footers).length ? footers : null
      }, 6000)
      await shot(c, "t1-footer-today")
      const seenToday = today || (await footersWithTimes(c, sid)).filter((f) => f.question >= 16)
      expect(today, `footers of today: ${seenToday.map((f) => `${visible(f.text)} (expected ${visible(f.expected)}, ${f.style})`).join("; ") || "none"}`)
      expect(today.every((f) => f.style === "time"), `a question of today is not "time": ${today.map((f) => f.style)}`)
      // Back to the day before: 15 and its reply.
      const s = await bring(c, 15)
      await c.app.ins.action(square(s, 15).key, "click")
      await settled(c, sid)
      const before = await until(async () => {
        const footers = (await footersWithTimes(c, sid)).filter((f) => f.question <= 15)
        return footers.length && !wrong(footers).length ? footers : null
      }, 6000)
      await shot(c, "t1-footer-day-before")
      const seenBefore = before || (await footersWithTimes(c, sid)).filter((f) => f.question <= 15)
      expect(before, `footers of the day before: ${seenBefore.map((f) => `${visible(f.text)} (expected ${visible(f.expected)}, ${f.style})`).join("; ") || "none"}`)
      expect(before.every((f) => f.style !== "time"), `a question of the day before shows only the time: ${before.map((f) => f.text)}`)
      // Leave the conversation at its end again: the app remembers where a session was read, and R19 opens it there.
      await c.helper.order("scroll", { sessionId: sid, messageId: (await list(c, sid)).users.at(-1) })
      await settled(c, sid)
      const last = today.at(-1)
      c.t1 = { en: last.text }
      return pass(`today: ${today.map((f) => visible(f.text)).join(", ")}; the day before: ${before.map((f) => visible(f.text)).join(", ")}; each the app's own I18n.Date of its question (TZ ${c.tz})`)
    },
  },
  {
    id: "U1",
    title: "Use again from the app's message menu: the draft stays, the text goes in on a line of its own, nothing is sent",
    run: async (c) => {
      const { id, texts } = await reuseSession(c)
      await open(c, id)
      await sleep(1500)
      const numbers = await list(c, id)
      expect(numbers.users.length === 2, `${numbers.users.length} questions in the sample session`)
      // What the server answers for the message, and for one that does not exist (as a rewound one).
      const real = await c.helper.order("get", { path: `/api/session/${id}/message/${numbers.users[1]}` })
      const missingID = `${numbers.users[1].slice(0, -6)}zzzzzz`
      const missing = await c.helper.order("get", { path: `/api/session/${id}/message/${missingID}` })
      c.u1 = { real, missing }
      const draft = await c.helper.order("draft", { text: "Sample draft" })
      expect(draft === "Sample draft", `the draft reads ${visible(draft)}`)
      const sent = (await c.api.messages(id)).length
      // The question with a note: its row says the note stays behind.
      let menu = await messageMenu(c, `u-${numbers.users[0]}`)
      const filesRows = menu.rows.filter((row) => /opencode-waypoints\.reuse(\.files)?$/.test(row.key ?? ""))
      await shot(c, "u1-message-menu-note")
      await escape(c)
      await sleep(400)
      expect(filesRows.length === 1 && /reuse\.files$/.test(filesRows[0].key) && filesRows[0].label === "Use again (without attachments)" && !filesRows[0].disabled, `rows on the question with a note: ${JSON.stringify(filesRows)}`)
      // The text-only question: "Use again".
      menu = await messageMenu(c, `u-${numbers.users[1]}`)
      const rows = menu.rows.filter((row) => /opencode-waypoints\.reuse(\.files)?$/.test(row.key ?? ""))
      await shot(c, "u1-message-menu")
      if (!(rows.length === 1 && /\.reuse$/.test(rows[0].key) && rows[0].label === "Use again" && !rows[0].disabled)) {
        await escape(c)
        throw new Error(`rows on the text-only question: ${JSON.stringify(rows)}`)
      }
      await c.app.ins.action(rows[0].key, "click")
      const after = await composerWith(c, texts[1])
      await sleep(2000)
      const count = (await c.api.messages(id)).length
      await shot(c, "u1-composer")
      expect(after.text === `Sample draft\n${texts[1]}`, `the composer reads ${visible(after.text)}, not the draft, a line break and the text`)
      expect(count === sent, `${count - sent} messages more in the session: something was sent`)
      await c.helper.order("draft", { text: "" })
      return pass(
        `note row "${filesRows[0].label}"; "${rows[0].label}" turned the draft "Sample draft" into ${visible(after.text)} (composer focused: ${after.focused}); ${count} messages before and after; ` +
          `GET of the message ok=${real.ok} status=${real.status}; GET of a message that does not exist ok=${missing.ok} status=${missing.status} error ${JSON.stringify(missing.error)}`,
      )
    },
  },
  {
    id: "U2",
    title: "Use again from a square's menu; with Settings open picking it inserts nothing and breaks nothing",
    run: async (c) => {
      const { id, texts } = await reuseSession(c)
      await open(c, id)
      await sleep(1000)
      // Does Text() show InsertText at once (same task) on the conversation? Waypoints relies on it.
      await c.helper.order("draft", { text: "" })
      const probe = await c.helper.order("insertProbe", { text: "Sample probe" })
      c.u2 = { probe }
      const draft = await c.helper.order("draft", { text: "Sample draft" })
      expect(draft === "Sample draft", `the draft reads ${visible(draft)}`)
      const sent = (await c.api.messages(id)).length
      const squareMenu = async (number) => {
        const s = await strip(c)
        const target = square(s, number)
        expect(target, `square ${number} not shown: ${describeStrip(s)}`)
        await c.app.ins.action(target.key, "contextMenu")
        const menu = await until(async () => readMenu(await elements(c)), 5000)
        expect(menu, `the menu of square ${number} did not open`)
        return menu.rows.find((row) => row.key === "popup-item-reuse")
      }
      const noteRow = await squareMenu(1)
      await escape(c)
      await sleep(400)
      expect(noteRow?.label === "Use again (without attachments)" && !noteRow.disabled, `square 1 (with a note): ${JSON.stringify(noteRow)}`)
      const row = await squareMenu(2)
      await shot(c, "u2-square-menu")
      if (!(row?.label === "Use again" && !row.disabled)) {
        await escape(c)
        throw new Error(`square 2: ${JSON.stringify(row)}`)
      }
      await c.app.ins.action("popup-item-reuse", "click")
      const after = await composerWith(c, texts[1])
      await sleep(2000)
      const count = (await c.api.messages(id)).length
      await shot(c, "u2-composer")
      expect(after.text === `Sample draft\n${texts[1]}`, `the composer reads ${visible(after.text)}, not the draft, a line break and the text`)
      expect(count === sent, `${count - sent} messages more in the session: something was sent`)
      await c.helper.order("draft", { text: "" })
      // Settings: the app keeps the session's composer "active" under it, so the row is offered as
      // the app decides; the plugin cannot see Settings. Picking it must insert nothing and break nothing.
      const settings = await openSettings(c)
      expect(settings, "Settings did not open")
      const inSettings = await composer(c)
      c.u2.settingsProbe = await c.helper.order("insertProbe", { text: "Sample probe" })
      let offered
      let inside
      try {
        if (home(c) === "header") {
          // The conversation is not drawn under Settings, nor the strip with it: there is no menu to open.
          await sleep(800)
          expect(!(await strip(c)).drawn, "the strip is still drawn with Settings open")
        } else offered = await squareMenu(2)
        await shot(c, "u2-square-menu-settings")
        if (offered && !offered.disabled) {
          await c.app.ins.action("popup-item-reuse", "click")
          await sleep(2500)
          inside = await composer(c)
        } else if (offered) await escape(c)
        await sleep(400)
      } finally {
        if ((await elements(c)).some((each) => each.key === "settings-page")) await escape(c)
        await sleep(1200)
      }
      const closed = await composer(c)
      const problems = await c.helper.order("console", { plugin: "opencode-waypoints" })
      const noisy = problems.filter((line) => line.level !== "log" && line.level !== "info" && line.level !== "debug")
      const probed = (p) => `same task ${visible(p.same)}, a frame later ${visible(p.frame)}`
      const settingsNote = `in Settings (composer active ${inSettings.active}, routed ${inSettings.routed === id ? "this session" : inSettings.routed}) ${offered ? `the row is "${offered.label}" ${offered.disabled ? "disabled" : "enabled"}` : "there is no strip"}${inside ? `; picked, the composer reads ${visible(inside.text)}` : ""}; after Settings closed it reads ${visible(closed.text)}; InsertText then Text(): conversation ${probed(c.u2.probe)}, Settings ${probed(c.u2.settingsProbe)}`
      expect(home(c) === "header" || offered?.label === "Use again", `no Use again row in Settings: ${JSON.stringify(offered)}`)
      expect((await until(async () => (await strip(c)).drawn, 5000)) === true, "the strip did not come back after Settings")
      expect(closed.text === "" && (!inside || inside.text === ""), `something was inserted from Settings: ${settingsNote}`)
      expect(!noisy.length, `console: ${noisy.map((line) => `${line.level}: ${line.message}`).join(" | ")}`)
      return pass(`square 1 "${noteRow.label}"; square 2 "${row.label}" turned the draft into ${visible(after.text)} (focused: ${after.focused}); ${count} messages before and after; ${settingsNote}`)
    },
  },
  {
    id: "M1",
    title: "the compaction line's menu puts the marked messages before it in the composer: the draft stays, nothing is sent",
    run: async (c) => {
      const sandbox = join(c.profile.root, "work", "sandbox")
      const id = (await c.api.post("/api/session", { title: "waypoints · remember", location: { directory: sandbox } })).id
      const send = async (text) => {
        await c.api.post(`/api/session/${id}/prompt`, { text })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      await send("Sample decision: keep the list offline")
      await send("Sample second message,\nwith two lines")
      await c.api.post(`/api/session/${id}/compact`, {})
      await c.api.post(`/api/experimental/session/${id}/wait`)
      await send("Sample message after the compaction")
      await open(c, id)
      await sleep(1500)
      const line = async () => (await strip(c)).entries.find((entry) => entry.kind === "compaction")
      const bare = await line()
      expect(bare, `no compaction line: ${describeStrip(await strip(c))}`)
      expect(!/Right-click/.test(bare.label ?? ""), `a line with nothing marked before it says ${visible(bare.label)}`)
      for (const [number, color] of [[1, "green"], [2, "purple"], [3, "red"]]) await markSquare(c, number, color)
      await nameMark(c, 1, "Offline")
      const told = await until(async () => (/Right-click/.test((await line())?.label ?? "") ? line() : null), 5000)
      expect(told, "the line does not say it has a menu")
      const resting = c.tool("input.py", "hover", ...center(told), 2.5)
      const hint = await until(async () => (await elements(c)).find((each) => /\nRight-click to remind/.test(each.text ?? "") && each.rect[2] > 1), 2200, 100)
      await sleep(400)
      await shot(c, "m1-line-hover")
      await resting
      expect(hint, "the line shows no hint under the pointer")
      await sleep(500)
      await c.helper.order("draft", { text: "Sample draft" })
      const sent = (await c.api.messages(id)).length
      // A right click of the pointer: the line is only 10 points wide.
      await pointer(c, "rclick", told.rect)
      const menu = await until(async () => readMenu(await elements(c)), 5000)
      await sleep(400)
      await shot(c, "m1-line-menu")
      const row = menu?.rows.find((each) => each.key === "popup-item-remember")
      expect(row?.label === "Remind the agent of what is marked (2)" && !row.disabled, `the line's menu: ${JSON.stringify(menu?.rows)}`)
      await c.app.ins.action("popup-item-remember", "click")
      const after = await composerWith(c, "with two lines")
      await sleep(2000)
      await shot(c, "m1-composer")
      const wanted = "Sample draft\nKeep in mind these earlier messages of mine:\n\n#1 · Offline\nSample decision: keep the list offline\n\n#2\nSample second message,\nwith two lines"
      expect(after.text === wanted, `the composer reads ${visible(after.text)}`)
      // The command: every marked message, also the one after the compaction.
      await c.helper.order("draft", { text: "" })
      expect((await c.helper.order("command", { id: "opencode-waypoints.remember" })) === true, "the command did not run")
      const all = await composerWith(c, "after the compaction")
      expect(/#3\nSample message after the compaction$/.test(all.text), `the command gave ${visible(all.text)}`)
      const count = (await c.api.messages(id)).length
      expect(count === sent, `${count - sent} messages more in the session: something was sent`)
      await c.helper.order("draft", { text: "" })
      return pass(`"${row.label}" turned the draft into ${visible(after.text)} (focused: ${after.focused}); the command took all 3; ${count} messages before and after`)
    },
  },
  {
    id: "F1",
    title: "Waypoints: find a message: typing filters the list, and picking one jumps to it",
    run: async (c) => {
      await open(c, c.sessions.long)
      await sleep(800)
      const started = Date.now()
      expect((await c.helper.order("command", { id: "opencode-waypoints.find" })) === true, "the command did not run")
      const rows = async () =>
        (await elements(c)).filter((each) => /^plugin-prompt-opt-\d+$/.test(each.key ?? "")).map((each) => ({ text: each.label ?? "", rect: each.rect }))
      try {
        const opened = await until(async () => ((await rows()).length ? rows() : null), 8000)
        const took = Date.now() - started
        writeFileSync(join(c.shots, "f1-tree.json"), JSON.stringify(await elements(c), null, 1))
        await shot(c, "f1-dialog")
        expect(opened, "no list of messages")
        expect(/^#230 · /.test(opened[0].text), `the first row is ${opened[0].text}`)
        await type(c, "message 37")
        const found = await until(async () => {
          const now = await rows()
          return now.length === 1 ? now : null
        }, 5000)
        await shot(c, "f1-filtered")
        expect(found?.[0].text === "#37 · message 37", `"message 37" leaves ${(await rows()).slice(0, 5).map((each) => each.text).join(" | ")}`)
        await pointer(c, "click", found[0].rect)
        const landed = await until(async () => ((await reading(c, c.sessions.long)) === 37 ? 37 : null), 10_000)
        await shot(c, "f1-landed")
        expect(landed === 37, `it reads ${await reading(c, c.sessions.long)}`)
        const selected = await until(async () => ((await strip(c)).squares.find((each) => each.selected)?.number === 37 ? 37 : null), 5000)
        expect(selected === 37, `the square selected is not 37: ${describeStrip(await strip(c))}`)
        return pass(`list of 230 in ${took} ms, newest first; "message 37" left one row; picking it landed on 37, its square selected`)
      } catch (error) {
        await escape(c) // the list must not stay over the next steps
        throw error
      }
    },
  },
  {
    id: "R19",
    title: "the look, light and dark: active, marked, marked+active, gap dots, day line, ↩, ★",
    run: async (c) => {
      const sid = c.sessions.days
      const seen = {}
      const note = (name, value) => {
        if (value && !seen[name]) seen[name] = value
      }
      const look = (s, read) => {
        const spacing = s.entries.findIndex((e, i) => i > 0 && e.kind === "square" && s.entries[i - 1].kind === "square")
        note("active square (selected + border)", s.squares.some((e) => e.selected && !colorOf(e.fill) && e.border) && `fill ${s.squares.find((e) => e.selected).fill}, border ${s.squares.find((e) => e.selected).border}`)
        note("marked square", s.squares.some((e) => colorOf(e.fill) && !e.selected) && s.squares.filter((e) => colorOf(e.fill) && !e.selected).map((e) => `${e.number} ${colorOf(e.fill)}`).join(", "))
        // A marked square being read keeps its colour and gets an outline, which the tree does not give.
        const readSquare = read !== undefined && square(s, read)
        note("marked + active", readSquare && colorOf(readSquare.fill) && !s.squares.some((e) => e.selected) && `${read} ${colorOf(readSquare.fill)} while the app reads it, no square selected: the outline is in the shots`)
        for (const gap of s.entries.filter((e) => e.kind === "gap")) {
          note("gap with dots", gap.dots.length && `[${gap.from}–${gap.to}] dots ${gap.dots.map(colorOf).join(",")}`)
        }
        note("day line", s.entries.some((e) => e.kind === "day") && `help "${s.entries.find((e) => e.kind === "day").help}"`)
        note("compaction line", s.entries.some((e) => e.kind === "compaction") && "seen")
        note("↩", s.back.on && "seen")
        note("★", s.star.on && "seen")
        const axis = s.place === "header" ? 0 : 1
        note("space between squares", spacing > 0 && `${Math.round(s.entries[spacing].rect[axis] - s.entries[spacing - 1].rect[axis] - s.entries[spacing - 1].rect[axis + 2])} pt`)
      }
      await open(c, c.sessions.short)
      let s = await open(c, sid)
      s = await until(async () => {
        const now = await strip(c)
        return now.squares.some((e) => e.selected) ? now : null
      }, 5000)
      look(s)
      const shots = [await shot(c, "r19-active-light")]
      await bring(c, 5)
      await markSquare(c, 5, "purple")
      await bring(c, 15)
      await markSquare(c, 15, "green")
      // Opening again puts the window back at the end: 5 and 15 are in a gap.
      await open(c, c.sessions.short)
      s = await open(c, sid)
      s = await until(async () => {
        const now = await strip(c)
        return now.squares.some((e) => e.selected) ? now : null
      }, 5000)
      const active = s.squares.find((e) => e.selected)
      const other = s.squares.find((e) => !e.selected && e.number > 20)
      await markSquare(c, other.number, "orange")
      await markSquare(c, active.number, "blue")
      // The square being read may have moved while the menus were open: mark the one selected now.
      for (let i = 0; i < 3; i++) {
        const now = await strip(c)
        const selected = now.squares.find((e) => e.selected)
        if (!selected || colorOf(selected.fill)) break
        await markSquare(c, selected.number, "blue")
      }
      look(await strip(c))
      shots.push(await shot(c, "r19-look-light"))
      const background = async () => (await elements(c)).find((each) => each.key === "zoom")?.fill
      const lightBackground = await background()
      await colorScheme(c, "Dark")
      const darkBackground = await background()
      expect(darkBackground && darkBackground !== lightBackground, `the window did not turn dark (background ${lightBackground} → ${darkBackground})`)
      const darkStrip = await strip(c)
      shots.push(await shot(c, "r19-look-dark"))
      // Jump to 15 (green): marked + active, ↩, and the day line under it.
      s = await bring(c, 15)
      await c.app.ins.action(square(s, 15).key, "click")
      const read15 = await noteJump(c, "R19 click", 15, sid)
      look(await strip(c), read15)
      shots.push(await shot(c, "r19-day-line-dark"))
      await colorScheme(c, "Light")
      // Closing Settings puts the conversation back at the end: to 15 again.
      s = await bring(c, 15)
      await c.app.ins.action(square(s, 15).key, "click")
      await settled(c, sid)
      look(await strip(c), read15)
      shots.push(await shot(c, "r19-day-line-light"))
      note("blink while seeking (loopPhase)", c.r2?.blinking && `R2: phase ${c.r2.blinking.phase}, help "${c.r2.blinking.help}"`)
      const inks = darkStrip.squares.filter((e) => colorOf(e.fill)).map((e) => `${colorOf(e.fill)} ink ${e.ink === INK[colorOf(e.fill)] ? "ok" : e.ink}`)
      for (const name of ["active square (selected + border)", "marked square", "marked + active", "gap with dots", "day line", "↩", "★", "space between squares", "blink while seeking (loopPhase)"]) seen[name] ??= false
      const missing = Object.entries(seen).filter(([, v]) => !v).map(([k]) => k)
      const detail = `background light ${lightBackground}, dark ${darkBackground}; ${Object.entries(seen).map(([k, v]) => `${k}: ${v || "NOT seen"}`).join("; ")}; dark: ${inks.join(", ")}; shots: ${shots.map((path) => path.split("/").at(-1)).join(", ")}`
      return missing.length ? fail(detail) : pass(detail)
    },
  },
  {
    id: "J1",
    title: "after a jump, the square selected is the one asked for",
    run: (c) => {
      const jumps = c.jumps ?? []
      if (!jumps.length) return skip("no jump was made")
      const text = jumps.map((j) => `${j.how}: asked ${j.asked}, the app reads ${j.read}, ${j.selected !== undefined ? `selected ${j.selected}` : j.marked ? "marked (outline)" : "none selected"}`).join("; ")
      // A marked square being read has an outline instead of the selected fill: none is selected then.
      const off = jumps.filter((j) => j.read !== j.asked || (j.selected !== j.asked && !(j.selected === undefined && j.marked)))
      // OpenCode Desktop 2.6.1 leaves a loaded message 64 pt down after the first ScrollToMessage
      // and reads the reply above it; the jump scrolls once more (src/app/jump.ts). This step
      // catches the strip selecting the message before the one asked for.
      return off.length ? fail(`${off.length} of ${jumps.length} jumps select another square: ${text}`) : pass(text)
    },
  },
  {
    id: "R24",
    title: "the command palette lists the six commands, and picking one runs it",
    run: async (c) => {
      await open(c, c.sessions.long)
      // OpenCode Desktop 2.6.1 and 2.6.4: mod+K (Ctrl+K on Linux) opens "Search files, commands, and sessions".
      await c.tool("input.py", "key", "ffe3", "6b")
      const input = await until(async () => (await elements(c)).find((each) => each.key === "switcher-input"), 5000)
      expect(input, "Ctrl+K opened no palette")
      await type(c, "Waypoints")
      // The rows are `palette-row-command:<id>` in 2.6.1 and `sw-command:<id>` in 2.6.4.
      const ids = ["toggle", "back", "focus", "find", "remember", "diagnose"].map((id) => `command:opencode-waypoints.${id}`)
      const rows = await until(async () => {
        const all = await elements(c)
        const found = ids.map((id) => all.find((each) => each.key === `palette-row-${id}` || each.key === `sw-${id}`))
        return found.every(Boolean) ? found : null
      }, 5000)
      await shot(c, "r24-palette")
      if (!rows) {
        const seen = (await elements(c)).filter((each) => /^(palette-row-|sw-command:)/.test(each.key ?? "")).map((each) => each.label)
        await escape(c)
        return fail(`not all six commands are listed for "Waypoints": ${seen.join(" | ")}`)
      }
      await c.app.ins.action(rows.at(-1).key, "click")
      const text = await until(async () => (await elements(c)).find((each) => /Problems:/.test(each.text ?? ""))?.text, 5000)
      const ok = (await elements(c)).find((each) => each.role === "button" && each.label === "OK")
      if (ok) await c.app.ins.action(ok.key ?? "", "click").catch(() => escape(c))
      else await escape(c)
      expect(text, "picking Waypoints: diagnostics in the palette showed no report")
      return pass(`Ctrl+K, "Waypoints": ${rows.map((row) => row.label).join(" | ")}; picking "${rows.at(-1).label}" showed the report`)
    },
  },
  {
    id: "R25",
    title: "a message sent from the composer is the square selected",
    run: async (c) => {
      // The app reads the message at the top of the screen; right after a send that is the reply before.
      const sandbox = join(c.profile.root, "work", "sandbox")
      const id = (await c.api.post("/api/session", { title: "waypoints · sent", location: { directory: sandbox } })).id
      for (const text of ["sent 1, long reply please", "sent 2, long reply please", "sent 3"]) {
        await c.api.post(`/api/session/${id}/prompt`, { text })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      await open(c, id)
      await sleep(1500)
      const all = await elements(c)
      const box = all.find((each) => each.role === "textbox" && each.rect[1] > 600) ?? all.find((each) => each.role === "textbox")
      expect(box, "no composer")
      await pointer(c, "click", box.rect)
      await sleep(300)
      await type(c, "sent 4")
      await c.tool("input.py", "key", "ff0d")
      const selected = async () => (await strip(c)).squares.find((entry) => entry.selected)?.number
      const landed = await until(async () => ((await selected()) === 4 ? 4 : null), 8000)
      const read = (await c.helper.order("state")).active
      await sleep(2000)
      const after = await selected()
      await shot(c, "r25-sent")
      expect(landed === 4 && after === 4, `selected ${landed ?? "none"} then ${after ?? "none"} after sending message 4 (the app reads ${read}): ${describeStrip(await strip(c))}`)
      return pass(`message 4 selected at once and 2 s later; the app reads ${read}`)
    },
  },
  {
    id: "R25b",
    title: "scrolling up after a send goes through every message, and back at the end the last one is selected",
    run: async (c) => {
      const sandbox = join(c.profile.root, "work", "sandbox")
      const id = (await c.api.post("/api/session", { title: "waypoints · sent and scrolled", location: { directory: sandbox } })).id
      for (const text of ["scroll 1, long reply please", "scroll 2, long reply please", "scroll 3, long reply please"]) {
        await c.api.post(`/api/session/${id}/prompt`, { text })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      await open(c, id)
      await sleep(1500)
      const all = await elements(c)
      const box = all.find((each) => each.role === "textbox" && each.rect[1] > 600) ?? all.find((each) => each.role === "textbox")
      const area = all.find((each) => each.key === `scroll-${id}`)
      expect(box && area, "no composer or no conversation scroll area")
      const at = [Math.round(area.rect[0] + area.rect[2] / 2), Math.round(area.rect[1] + area.rect[3] / 2)]
      await pointer(c, "click", box.rect)
      await sleep(300)
      await type(c, "scroll 4")
      await c.tool("input.py", "key", "ff0d")
      const selected = async () => (await strip(c)).squares.find((entry) => entry.selected)?.number
      expect(await until(async () => (await selected()) === 4, 8000), `message 4 is not selected after sending it: ${describeStrip(await strip(c))}`)
      await sleep(2500)
      // One turn of the wheel at a time: what the app reads at the top, and the square selected.
      const trace = async (step, times) => {
        const seen = [`${await reading(c, id)}→${await selected()}`]
        for (let i = 0; i < times; i++) {
          await c.helper.order("activeRate")
          await c.tool("input.py", "scroll", ...at, step)
          await sleep(350)
          const { changes } = await c.helper.order("activeRate")
          seen.push(`${await reading(c, id)}→${await selected()}(${changes})`)
        }
        return seen
      }
      const up = await trace(-2, 22)
      await shot(c, "r25b-up")
      const down = await trace(2, 26)
      await shot(c, "r25b-end")
      const number = (entry) => Number(/→(\d+)/.exec(entry)?.[1])
      const text = `read→selected (signals), up: ${up.join(" ")}; down: ${down.join(" ")}`
      for (const way of [up, down]) {
        const numbers = way.map(number)
        expect(numbers.every((n, i) => i === 0 || Math.abs(n - numbers[i - 1]) <= 1), `a message was skipped; ${text}`)
      }
      expect(up.some((entry) => number(entry) === 3), `3 was never selected on the way up; ${text}`)
      expect(number(down.at(-1)) === 4, `back at the end, 4 is not selected; ${text}`)
      // A jump far away takes the end off the screen at once.
      const press = async (n) => pointer(c, "click", square(await strip(c), n).rect)
      await press(1)
      expect(await until(async () => (await selected()) === 1, 5000), `after a click on 1 the square selected is ${await selected()}`)
      // The pointer stays off the strip, which follows the reading only then.
      await c.tool("input.py", "scroll", ...at, 60)
      expect(await until(async () => (await selected()) === 4, 5000), `at the end again the square selected is ${await selected()}`)
      // A reply under way: nothing under it says where it ends.
      const mock = `http://127.0.0.1:${c.profile.ports.mock}`
      await fetch(`${mock}/hold`, { method: "POST" })
      let held
      try {
        await pointer(c, "click", box.rect)
        await type(c, "scroll 5, long reply please")
        await c.tool("input.py", "key", "ff0d")
        expect(await until(async () => (await selected()) === 5, 8000), `message 5 is not selected after sending it: ${describeStrip(await strip(c))}`)
        await sleep(1500)
        held = [await trace(-3, 5), await trace(3, 7)]
        await shot(c, "r25b-held")
      } finally {
        await fetch(`${mock}/release`, { method: "POST" })
      }
      const heldText = `with the reply held, up: ${held[0].join(" ")}; down: ${held[1].join(" ")}`
      expect(number(held[0].at(-1)) < 5 && number(held[1].at(-1)) === 5, heldText)
      // The long reply comes and the app follows it.
      await sleep(4000)
      const done = `${await reading(c, id)}→${await selected()}`
      await shot(c, "r25b-long")
      expect(number(done) === 5, `after the long reply: ${done}`)
      return pass(`${text}; ${heldText}; after the long reply ${done}`)
    },
  },
  {
    id: "R23",
    title: "a session deleted on its server: its marks are never dropped before the server says it is gone",
    run: async (c) => {
      // The check deletes a session of the disposable profile through the profile's own server;
      // Waypoints itself never changes a session.
      const sandbox = join(c.profile.root, "work", "sandbox")
      const id = (await c.api.post("/api/session", { title: "waypoints · deleted", location: { directory: sandbox } })).id
      for (const text of ["deleted 1", "deleted 2"]) {
        await c.api.post(`/api/session/${id}/prompt`, { text })
        await c.api.post(`/api/experimental/session/${id}/wait`)
      }
      const key = `local/${id}`
      const kept = async () => Boolean((await storedMarks(c))?.sessions?.[key])
      await open(c, id)
      await markSquare(c, 1, "orange")
      expect(await until(kept, 5000), "the mark was not stored")
      await open(c, c.sessions.long)
      await sleep(1500)
      expect(await kept(), "the mark went when another session was opened")
      // Deleted while the window shows it.
      await open(c, id)
      await c.api.del(`/api/session/${id}`)
      await sleep(4000)
      const routedAfter = (await state(c)).routed
      const keptAfter = await kept()
      await shot(c, "r23-deleted")
      // Asked to show it again by id.
      await c.helper.order("open", { sessionId: id })
      await sleep(4000)
      const reopened = (await state(c)).routed
      const keptReopened = await kept()
      const gone = await c.helper.order("get", { path: `/api/session/${id}` })
      const detail =
        `deleted while shown: the app then routes ${routedAfter === id ? "it still" : "another session"}, mark ${keptAfter ? "kept" : "dropped"}; ` +
        `opening it again by id: routed ${reopened === id ? "it" : "another session"}, mark ${keptReopened ? "kept" : "dropped"}; ` +
        `GET of the session now ok=${gone.ok} status=${gone.status} error ${JSON.stringify(gone.error ?? null)}`
      // In OpenCode Desktop 2.6.1 the app never routes a deleted session again, so Waypoints never
      // hears the server's not-found: the mark must still be there.
      expect(keptAfter && keptReopened, `the mark was lost: ${detail}`)
      return pass(`mark stored and kept while the session existed; ${detail}`)
    },
  },
  {
    id: "R16",
    title: "no problems recorded and no plugin warning during the run",
    run: async (c) => {
      const lines = await c.helper.order("console", { plugin: "opencode-waypoints" })
      await c.helper.order("command", { id: "opencode-waypoints.diagnose" })
      const text = await until(async () => (await elements(c)).find((each) => /Problems:/.test(each.text ?? ""))?.text, 5000)
      await shot(c, "r16-diagnose")
      const ok = (await elements(c)).find((each) => each.role === "button" && each.label === "OK")
      if (ok) await c.app.ins.action(ok.key ?? "", "click").catch(() => escape(c))
      else await escape(c)
      const problems = /Problems: (.*)/.exec(text ?? "")?.[1]
      const noisy = lines.filter((line) => line.level !== "log" && line.level !== "info" && line.level !== "debug")
      expect(text, "the diagnose dialog did not show")
      expect(problems === "None", `Problems: ${problems}`)
      expect(!noisy.length, `console: ${noisy.map((line) => `${line.level}: ${line.message}`).join(" | ")}`)
      return pass(`diagnose: ${text.split("\n").join(" / ")}; console lines of Waypoints: ${lines.length}`)
    },
  },
  {
    id: "R5b",
    title: "the red mark and its name are still there after the app restarts",
    run: async (c) => {
      if (!c.r5) return skip("R5 did not mark")
      await c.app.launch()
      c.freshLaunch = true
      const s = await open(c, c.sessions.long)
      await bring(c, c.r5.number)
      const kept = await until(async () => (await strip(c)).squares.find((e) => e.id === c.r5.id), 5000)
      expect(kept, `square ${c.r5.number} not shown after restart: ${describeStrip(s)}`)
      expect(kept.fill === MARK.red, `square ${c.r5.number} is ${kept.fill} after restart`)
      expect(!c.r5.name || kept.label.endsWith(`: ${c.r5.name}`), `its name after a restart: ${visible(kept.label)}`)
      return pass(`square ${c.r5.number} red${c.r5.name ? " and named" : ""} after a restart`)
    },
  },
  {
    id: "R1h",
    title: "scrolling up pages older history in: Timeline.Changed fires, the strip stays (and 3000 with --big)",
    run: async (c) => {
      // Waypoints does not reload on Timeline.Changed (src/app/session.ts): OpenCode Desktop 2.6.1
      // fires it for every page of older turns, while nothing in the list changes. It needs a launch
      // that has not loaded the history yet: R5b's. Not a launch of its own right after a setting
      // changed: a relaunch seconds after R20 switched the strip back on came up with it off.
      if (!c.freshLaunch) await c.app.launch()
      // A few pages are enough to see it: with thousands of turns loaded the element tree gets too
      // big for the inspector to answer within its 30 s.
      const page = async (sid, label, most) => {
        await open(c, sid)
        // From the newest message: the app may restore a place further up.
        await c.helper.order("scroll", { sessionId: sid, messageId: (await list(c, sid)).users.at(-1) })
        await sleep(1500)
        const before = await strip(c)
        const all = await elements(c)
        const area = all.find((each) => each.key === `scroll-${sid}`)
        expect(area, "no conversation scroll area")
        const at = [Math.round(area.rect[0] + area.rect[2] / 2), Math.round(area.rect[1] + area.rect[3] / 2 + 32)]
        const first = (await state(c)).turns
        await c.helper.order("timelineChanges")
        let turns = first
        let rounds = 0
        for (; rounds < most; rounds++) {
          await c.tool("input.py", "scroll", ...at, -60)
          await sleep(800)
          const now = (await state(c)).turns
          if (now === turns && rounds > 2) break
          turns = now
        }
        const changes = (await c.helper.order("timelineChanges")).changes
        const after = await strip(c)
        // The window of squares follows the message being read; the numbering must not change.
        const last = (s) => Math.max(0, ...s.squares.map((each) => each.number))
        expect(after.drawn && last(after) === last(before) && last(before) > 0, `${label}: the numbering changed while history paged in: ${describeStrip(before)} → ${describeStrip(after)}`)
        return `${label}: turns ${first} → ${turns} in ${rounds} rounds, Timeline.Changed ×${changes}, strip drawn, last square still ${last(after)}`
      }
      const lines = [await page(c.sessions.long, "230", 30)]
      if (c.sessions.big) lines.push(await page(c.sessions.big, "3000", 6))
      else lines.push("3000: not seeded (run with --big)")
      return pass(lines.join(" ‖ "))
    },
  },
  {
    id: "R18es",
    title: "where Settings shows Waypoints (Spanish)",
    run: async (c) => {
      await c.app.launch({ LANG: "es_ES.UTF-8" })
      await openSettings(c)
      let all = await elements(c)
      const navs = all.filter((each) => (each.key ?? "").startsWith("settings-nav-") && each.role === "tab").sort((a, b) => a.rect[1] - b.rect[1])
      const tab = navs.find((each) => each.key === "settings-nav-opencode-waypoints.waypoints")
      expect(tab, "no Waypoints page")
      await c.app.ins.action(tab.key, "click")
      await sleep(1000)
      all = await elements(c)
      const at = navs.indexOf(tab)
      const switches = all.filter((each) => each.role === "switch" && each.path.includes("settings")).map((each) => each.label)
      const heading = all.filter((each) => typeof each.text === "string" && each.text.trim() && each.rect[0] > 470 && each.rect[1] < 200 && each.rect[1] > 50).sort((x, y) => x.rect[1] - y.rect[1]).map((each) => each.text)
      const settingsLabel = all.find((each) => each.key === "settings" && each.role === "region")?.label ?? all.find((each) => each.key === "nav-settings")?.label
      c.r18es = { settingsLabel, before: navs[at - 1]?.label, label: tab.label, after: navs[at + 1]?.label, heading, switches }
      await shot(c, "r18-settings-es")
      await escape(c)
      return pass(`"${settingsLabel}" › left column "${c.r18es.before}" / [${tab.label}] / "${c.r18es.after}"; first line of the page: ${heading.join(" | ")}; switches: ${switches.join(" | ")}`)
    },
  },
  {
    id: "T1es",
    title: "the footer's time in Spanish, and the Use again rows",
    run: async (c) => {
      // R18es left the app in Spanish.
      const sid = c.sessions.days
      await open(c, sid)
      await c.helper.order("scroll", { sessionId: sid, messageId: (await list(c, sid)).users.at(-1) })
      await sleep(1500)
      const today = await until(async () => {
        const footers = (await footersWithTimes(c, sid)).filter((f) => f.question >= 16)
        return footers.length && footers.every((f) => f.number === f.question && f.text === f.expected && f.style === "time") ? footers : null
      }, 6000)
      await shot(c, "t1-footer-today-es")
      const seen = today || (await footersWithTimes(c, sid)).filter((f) => f.question >= 16)
      expect(today, `footers of today: ${seen.map((f) => `${visible(f.text)} (expected ${visible(f.expected)}, ${f.style})`).join("; ") || "none"}`)
      c.t1 = { ...c.t1, es: today.at(-1).text }
      const times = `today: ${today.map((f) => visible(f.text)).join(", ")}`
      // The rows of "Use again" as Spanish shows them, on a square of the sample session.
      if (!c.reuse) return skip(`${times}; the Use again rows were not checked: the sample session was not made (U1)`)
      await open(c, c.reuse.id)
      await sleep(1000)
      const labels = []
      for (const number of [1, 2]) {
        const target = square(await strip(c), number)
        expect(target, `square ${number} not shown`)
        await c.app.ins.action(target.key, "contextMenu")
        const menu = await until(async () => readMenu(await elements(c)), 5000)
        labels.push(menu?.rows.find((row) => row.key === "popup-item-reuse")?.label)
        if (menu) await escape(c)
        await sleep(400)
      }
      expect(labels[0] === "Volver a usar (sin adjuntos)" && labels[1] === "Volver a usar", `rows: ${JSON.stringify(labels)}`)
      return pass(`${times}; square 1 "${labels[0]}", square 2 "${labels[1]}"`)
    },
  },
]

/** `--via npm`: the installed package asks for consent, and once enabled draws the strip. */
export const NPM_STEPS = [
  {
    id: "R22",
    title: "installing from a registry: the consent dialog (no capability asked)",
    run: async (c) => {
      const dialog = await until(async () => {
        const all = await elements(c)
        return all.some((each) => /Enable plugin/i.test(each.text ?? "")) ? all : null
      }, 30_000)
      if (!dialog) {
        const ping = await c.helper.order("ping")
        return ping.plugins.includes("opencode-waypoints") ? fail("no consent dialog, and the plugin runs") : fail(`no consent dialog within 30 s; plugins: ${ping.plugins}`)
      }
      const texts = dialog.filter((each) => typeof each.text === "string" && each.text.trim() && each.rect[0] > 300 && each.rect[0] < 1100 && each.rect[1] > 150 && each.rect[1] < 750).sort((a, b) => a.rect[1] - b.rect[1] || a.rect[0] - b.rect[0]).map((each) => each.text.replace(/\/tmp\/opencode\/waypoints-real-[^/ ]+/g, "<profile>"))
      c.r22 = texts
      await shot(c, "r22-consent-npm")
      const enable = dialog.find((each) => each.role === "button" && /^Enable$/.test(each.label ?? ""))
      let ran = false
      let how = "no Enable button found"
      if (enable) {
        try {
          await c.app.ins.action(enable.key, "click")
          how = "Enable clicked through the tree"
        } catch (error) {
          await pointer(c, "click", enable.rect)
          how = `tree click refused (${error.message}); clicked with the pointer`
        }
        ran = await until(async () => (await c.helper.order("ping")).plugins.includes("opencode-waypoints"), 15_000)
      }
      const capabilities = texts.filter((text) => /capabilit|Run local programs/i.test(text))
      // Recorded wording (2.6.1): "UI and read-only access only — no privileged system capabilities requested."
      const none = texts.find((text) => /no privileged .*capabilities requested/i.test(text))
      const detail = `dialog: ${texts.join(" ¦ ")} — capability lines: ${capabilities.length ? capabilities.join(" ¦ ") : "none"}; ${how}; plugin running afterwards: ${ran ? "yes" : "no"}`
      expect(none, `no "no privileged … capabilities requested" line; ${detail}`)
      expect(enable, detail)
      expect(ran, `Enable did not start the plugin within 15 s; ${detail}`)
      return pass(detail)
    },
  },
  {
    id: "R22b",
    title: "the installed copy draws the strip",
    run: async (c) => {
      const ping = await c.helper.order("ping")
      if (!ping.plugins.includes("opencode-waypoints")) return skip(`Waypoints is not running (plugins: ${ping.plugins}); the Enable click did not register`)
      const s = await open(c, c.sessions.short)
      return pass(describeStrip(s))
    },
  },
]
