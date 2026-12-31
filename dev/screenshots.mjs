// Takes the pictures of the guides in the real OpenCode Desktop 2.6, headless, one disposable
// profile (dev/real/) per language, with the app in that language and drawn at scale 2 (a
// scale-2 virtual monitor: two pixels per point). For each language it writes docs/screenshots/<lang>/:
//   hero-dark.png, hero-light.png  the whole window (1400×868 points): the made-up session of
//                dev/demo.mjs, a mark the gap hides, two marks in view, a jump to the 4th question
//                (↩) and "↑ #n · time" under the replies, in the dark and light theme
// and seven feature pictures, in frames of 690×460 points (1380×920 pixels; jump.png and remember.png 780×520), cut from the left of
// a window whose side panel leaves the conversation that width, so the frame holds the session's
// header, with the strip in it, and the start of the conversation under it.
// Each shows another part of the conversation:
//   jump.png     after the jump to 4: ↩, the square being read, and message 4 at the top
//   time.png     an early question (2, else 3) with its reply and the "↑ #n · time" under it
//   reuse.png    question 7 and its square's menu: "Mark ▸", "Add a name…", "Remove mark", "Use again"
//   remember.png question 6 and the menu of the compaction line before it: "Remind the agent of what is marked"
//   marks.png    question 8 (marked orange) and ★ on: the strip shows only the marked messages
//   preview.png  the end of the conversation and the preview card of question 7, whose mark has a name,
//                under the strip
//   days.png     the two-day session: the strip's day and compaction lines and the day line's help,
//                over a part of the conversation where the help covers no text
// Every frame is placed from the rects of the app's own elements and message numbers, never fixed
// coordinates: a message's question starts below the header with some room, neither the header nor
// the frame's bottom edge cuts a line of text or a bubble, and the "↓" button is never in a frame. When no position at a
// message boundary gives such a frame, the conversation is moved a few points at a time with a
// touchpad pan until one does. A frame that still cuts is reported, and the run exits with 1.
// With --labels it also reads, in each of the app's nine languages, the words of the app that the
// guides quote (the Settings button and the tabs of Settings) and prints them as JSON.
//
// Usage: node dev/screenshots.mjs [--out DIR] [--only LANG[,LANG...]] [--picture NAME] [--labels] [--keep]
//   --out DIR   Where the <lang>/ folders go. Default: docs/screenshots.
//   --only      Only these languages (en es fr de it br zh ja ko). Default: all nine, one after another.
//   --picture   Write only this one (time, reuse, remember, marks, preview or days) and leave the rest as they are.
//   --labels    Also read the app's labels in en, es, fr, de, it, pt_BR, zh_CN, ja and ko (in the
//               first language's profile).
//   --keep      Stops everything but keeps the profile folders, and prints their paths.
//
// When a scene fails, the window's last state is saved as /tmp/opencode/waypoints-screenshots/<lang>-failed.png.
//
// Each language gets its own profile, and each profile downloads the app's browser engine
// (about 600 MB) on its first launch. Pictures are cut and optimized by dev/crop.py (Pillow).
//
// Only sample text reaches the pictures: the sessions are seeded from dev/demo.mjs and answered
// by the fake model provider. The profile is always closed and deleted, and the real OpenCode
// profile is compared before and after.
import { execFile } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { apiClient, createApp, midnightAt, numbering, pluginsFolder } from "./check.mjs"
import { helperChannel, readFooters, readMenu, readStrip as readStripOf } from "./check/drive.mjs"
import { bring, colorScheme, markSquare, nameMark, open, settled, shot, strip } from "./check/steps.mjs"
import { demo, demoDays, demoName } from "./demo.mjs"
import { start as startMock } from "./mock-provider.mjs"
import { inProfile, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { CLI } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
// Where a failed scene's last shot goes: outside the checkout, so it never joins the pictures.
const FAILED_SHOTS = "/tmp/opencode/waypoints-screenshots"
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const until = async (probe, timeout = 10_000, every = 200) => {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    last = await probe()
    if (last) return last
    await sleep(every)
  }
  return last
}

/** The app's language for each guide's pictures (`br` serves the Portuguese guide), and for each dictionary when reading labels. */
const LANGUAGES = { en: "en_US.UTF-8", es: "es_ES.UTF-8", fr: "fr_FR.UTF-8", de: "de_DE.UTF-8", it: "it_IT.UTF-8", br: "pt_BR.UTF-8", zh: "zh_CN.UTF-8", ja: "ja_JP.UTF-8", ko: "ko_KR.UTF-8" }
/** The local time the sample session starts at in the pictures: a working morning, 10:42. */
const CLOCK = 10 * 60 + 42
/**
 * The monitors, in pixels at scale 2. The heroes' window is 1400×868 points. The feature pictures
 * come from windows as wide, with the side panel open (`beside`) so that the conversation has the
 * width of the frame: a window that narrow would use the app's narrow layout, where the strip goes
 * to the window's edge. The windows are taller than the frame, so the app's "↓" button stays out of it.
 */
const DESK = { size: "2800x1800", scale: 2 }
const JUMP = { size: "2800x1784", scale: 2, name: "jump" }
const TALL = { size: "2800x2024", scale: 2, name: "tall" }
/** Room above a question's bubble under the header, in points. */
const ROOM = 12
/** The frame of the feature pictures, in points, and the one of jump.png and remember.png, whose menu is wide in some languages. */
const FRAMES = { usual: { w: 690, h: 460 }, jump: { w: 780, h: 520 } }
const PICTURES = ["time", "reuse", "remember", "marks", "preview", "days"]
let FRAME = FRAMES.usual
/**
 * When no message boundary gives a clean frame, the conversation is moved by `step` points at a
 * time, up to `steps` times each way (`pan`); after the jump to 4, down only, by `jump` points.
 */
const FINE = { step: 20, steps: 7, jump: 8, jumpSteps: 12 }
/** The largest pictures the guides take. */
const LIMIT = { hero: 400 * 1024, crop: 150 * 1024 }
/** The fills of the five marks (src/view/colors.ts), as the element tree gives them. */
const MARKS = new Set(["#e5484dff", "#f76b15ff", "#30a46cff", "#3e63ddff", "#8e4ec6ff"])
const marked = (entry) => MARKS.has(entry.fill)

function parse(argv) {
  const opts = { out: join(repo, "docs/screenshots"), only: Object.keys(LANGUAGES), labels: false, keep: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") opts.out = resolve(argv[++i])
    else if (argv[i] === "--only") opts.only = (argv[++i] ?? "").split(",").filter(Boolean)
    else if (argv[i] === "--picture") opts.picture = argv[++i] ?? ""
    else if (argv[i] === "--labels") opts.labels = true
    else if (argv[i] === "--keep") opts.keep = true
    else throw new Error(`Unknown option ${argv[i]}. See the top of dev/screenshots.mjs.`)
  }
  const unknown = opts.only.filter((language) => !LANGUAGES[language])
  if (unknown.length || !opts.only.length) throw new Error(`--only takes some of ${Object.keys(LANGUAGES).join(",")}${unknown.length ? `, not ${unknown.join(",")}` : ""}`)
  if (opts.picture !== undefined && !PICTURES.includes(opts.picture)) throw new Error(`--picture takes one of ${PICTURES.join(", ")}`)
  return opts
}

/** A POSIX TZ whose local time at `ms` is `minuteOfDay` (as midnightAt in dev/check.mjs, for any minute). */
function clockAt(ms, minuteOfDay) {
  const now = Math.floor((ms % 86_400_000) / 60_000)
  let offset = (((minuteOfDay - now) % 1440) + 1440) % 1440
  if (offset > 840) offset -= 1440
  const abs = Math.abs(offset)
  const hhmm = `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`
  return `<WPC>${offset >= 0 ? "-" : "+"}${hhmm}`
}

// ---- Sessions.

const prompt = async (api, id, text) => {
  await api.post(`/api/session/${id}/prompt`, { text })
  await api.post(`/api/experimental/session/${id}/wait`)
}
const compact = async (api, id) => {
  await api.post(`/api/session/${id}/compact`, {})
  await api.post(`/api/experimental/session/${id}/wait`)
}
const sandbox = (profile) => ({ location: { directory: join(profile.root, "work", "sandbox") } })

/** The made-up session in one language, with a compaction after the fifth question (as `node dev/seed.mjs demo`). */
async function seedDemo(api, profile, language) {
  const { title, turns } = demo[language]
  const session = await api.post("/api/session", { title, ...sandbox(profile) })
  const started = Date.now()
  for (const [index, [question]] of turns.entries()) {
    await prompt(api, session.id, question)
    if (index === 4) await compact(api, session.id)
  }
  return { id: session.id, started }
}

/**
 * The two-day session in one language, seeded as dev/check.mjs seeds "days": the first day, with a
 * compaction after its second question, then the second day from 3 s after the next whole minute.
 * The app runs it in a time zone whose midnight is that minute (midnightAt).
 */
async function seedDays(api, profile, language) {
  const { title, first, second } = demoDays[language]
  const session = await api.post("/api/session", { title, ...sandbox(profile) })
  for (const [index, question] of first.entries()) {
    await prompt(api, session.id, question)
    if (index === 1) await compact(api, session.id)
  }
  const split = (Math.floor(Date.now() / 60_000) + 1) * 60_000
  await sleep(split + 3000 - Date.now())
  for (const question of second) await prompt(api, session.id, question)
  return { id: session.id, split }
}

// ---- Rects and frames.

/** The smallest rect [x, y, w, h] holding every rect given. */
function union(...rects) {
  const all = rects.filter((rect) => rect && rect[2] > 0 && rect[3] > 0)
  if (!all.length) throw new Error("nothing to frame")
  const x = Math.min(...all.map((r) => r[0]))
  const y = Math.min(...all.map((r) => r[1]))
  const right = Math.max(...all.map((r) => r[0] + r[2]))
  const bottom = Math.max(...all.map((r) => r[1] + r[3]))
  return [x, y, right - x, bottom - y]
}
/** What the strip draws: ↩, its entries and ★ (its column is as tall as the window). */
const stripRect = (s) => union(s.back.on && s.back.rect, ...s.entries.map((entry) => entry.rect), s.star.on && s.star.rect)
const describe = (s) => s.entries.map((e) => (e.kind === "square" ? `${e.number}${e.selected ? "*" : ""}${marked(e) ? "m" : ""}` : e.kind === "gap" ? `[${e.from}–${e.to}${e.dots.length ? ` ${e.dots.length} dot` : ""}]` : e.kind)).join(" ")

/**
 * The frame of a feature picture: FRAME.w wide from the window's left edge (the whole conversation,
 * `beside` the side panel) and FRAME.h high from the top of the session's header, where the strip is.
 * Every rect of `need` must be whole in it, and those of `content`, which scroll with the
 * conversation, whole under the header too (a menu or a card is drawn over it).
 * What can cut a line of text or a bubble is the header, which the conversation scrolls behind, and
 * the frame's bottom edge: their cuts are counted, and the conversation is moved until there are none.
 */
function frame(all, sessionId, need, content) {
  const window = all.find((each) => each.key === "zoom")?.rect
  if (!window) throw new Error("no window rect (zoom)")
  const header = all.find((each) => each.key === "session-header")?.rect
  if (!header || !all.some((each) => each.key === `scroll-${sessionId}`)) throw new Error(`no conversation of ${sessionId} on screen`)
  const x = window[0]
  const top = header[1]
  const under = header[1] + header[3]
  const bottom = top + FRAME.h
  for (const each of [...need, ...content].filter((rect) => rect && rect[2] > 0 && rect[3] > 0)) {
    const [left, y, w, h] = each
    if (left < x - 0.5 || left + w > x + FRAME.w + 0.5 || y + h > bottom + 0.5 || y < (content.includes(each) ? under : top) - 0.5) throw new Error(`${each.map(Math.round)} is not whole in the frame ${[x, top, FRAME.w, FRAME.h].map(Math.round)} under the header (${Math.round(under)})`)
  }
  // The "↓" button (its key is jump-latest), shown while the conversation is not at its end.
  if (all.some((each) => each.key === "jump-latest" && each.rect[2] > 0 && each.opacity !== 0 && each.rect[1] < bottom)) throw new Error("the ↓ button is in the frame")
  const lines = conversationLines(all, x, x + FRAME.w).filter((each) => each.path.includes(`scroll-${sessionId}`))
  // A text or bubble across an edge is a cut; so is one touching it within 3 points, unless the
  // scene asked for it (inside `content`: a bubble a jump leaves flush under the header). Only what
  // scrolls counts: a menu, a card or a help is drawn over the header's edge, not cut by it.
  const through = (each, edge) => each.rect[1] < edge - 1 && each.rect[1] + each.rect[3] > edge + 1
  const touching = (each, edge) => each.rect[1] < edge + 3 && each.rect[1] + each.rect[3] > edge - 3
  const asked = (each) => content.some((r) => r && each.rect[1] >= r[1] - 0.5 && each.rect[1] + each.rect[3] <= r[1] + r[3] + 0.5 && each.rect[0] >= r[0] - 0.5 && each.rect[0] + each.rect[2] <= r[0] + r[2] + 0.5)
  const cut = [under, bottom].flatMap((edge) => lines.filter((each) => through(each, edge) || (!asked(each) && touching(each, edge))))
  return { rect: [x, top, FRAME.w, FRAME.h], cuts: cut.length, ...(cut.length ? { cut: cut.map((each) => `${each.key ?? each.role} ${JSON.stringify((each.text ?? "").slice(0, 24))} y ${Math.round(each.rect[1])}–${Math.round(each.rect[1] + each.rect[3])}`) } : {}) }
}

/** The texts and bubbles a frame must not cut: everything with text, and the question bubbles, between `x` and `end`. */
function conversationLines(all, x = 0, end = FRAME.w) {
  return all.filter((each) => ((typeof each.text === "string" && each.text.trim()) || each.key === "bubble") && each.rect[2] > 0 && each.rect[3] > 0 && each.opacity !== 0 && each.rect[0] + each.rect[2] > x && each.rect[0] < end)
}
/** A rect grown upwards by `room` points: a bubble with room above it. */
const roomAbove = (rect, room = ROOM) => [rect[0], rect[1] - room, rect[2], rect[3] + room]
const overlaps = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]

/** Runs dev/crop.py: `rect` (points) of `from`, grown by `pad`, saved optimized as `to`. */
async function crop(c, from, to, rect, pad = 0) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), from, to, ...rect.map((v) => String(Math.round(v))), "--pad", String(pad), "--scale", String(c.compositor.scale)])
  const [size, bytes, ...kind] = stdout.trim().split(" ")
  return { size, kb: Math.round(Number(bytes) / 102.4) / 10, bytes: Number(bytes), kind: kind.join(" ") }
}
async function save(c, path, placed, to) {
  const file = await crop(c, path, to, placed.rect)
  return { ...file, frame: placed.rect.map(Math.round), cuts: placed.cuts, ...(placed.cut ? { cut: placed.cut } : {}), ...(placed.from ? { from: placed.from } : {}) }
}

/**
 * Frames question `focal` with room above its bubble: the conversation is scrolled to question
 * `focal`, then to the one before, then two before (so `focal` sits lower, after a message
 * boundary), until a frame holds `focal`'s bubble with ROOM above it and `scene`'s rects, and its
 * edges cut nothing. Those positions are message boundaries; when none gives a clean frame, the
 * conversation is then moved from each of them a few points at a time, each way (`pan`), so the
 * lines fall elsewhere against the frame's edges. `scene()` stages the rest of the picture and
 * returns `{ need(all), undo() }`. The best try is kept when none is clean (the run then reports its cuts).
 */
async function around(c, sessionId, focals, name, scene, to) {
  const numbers = c.numbering(await c.api.messages(sessionId))
  let best
  const clean = () => best?.placed.cuts === 0
  const tries = [focals].flat().flatMap((focal) => [focal, focal - 1, focal - 2].filter((n) => n >= 1).map((anchor) => [focal, anchor]))
  const position = async (anchor) => {
    await c.helper.order("scroll", { sessionId, messageId: numbers.users[anchor - 1] })
    await settled(c, sessionId)
    await sleep(1000)
  }
  const look = async (focal, anchor, moved = 0) => {
    const where = `question ${focal}, with question ${anchor} at the top${moved ? `, moved ${Math.round(moved)} points` : ""}`
    const staged = await scene()
    try {
      const { all, path } = await capture(c, `${name}-${anchor}${moved ? `${moved > 0 ? "+" : ""}${Math.round(moved)}` : ""}`)
      const bubble = bubbleOf(all, numbers.users[focal - 1])
      if (!bubble) return
      let placed
      try {
        placed = frame(all, sessionId, staged.need(all, focal), [roomAbove(bubble.rect)])
      } catch (error) {
        console.log(`${name}: ${where.replace(",", "")}: ${error.message}`)
        return
      }
      if (moved || placed.cuts) console.log(`${name}: ${where}: frame cuts ${placed.cuts}${placed.cut ? ` (${placed.cut.join("; ")})` : ""}`)
      if (!best || placed.cuts < best.placed.cuts) best = { placed: { ...placed, from: where }, path, focal }
    } finally {
      await staged.undo?.()
    }
  }
  for (const [focal, anchor] of tries) {
    if (clean()) break
    await position(anchor)
    await look(focal, anchor)
  }
  for (const [focal, anchor] of tries)
    for (const sign of [1, -1]) {
      if (clean()) break
      await position(anchor)
      let moved = 0
      for (let step = 0; step < FINE.steps && !clean(); step++) {
        const got = await pan(c, sessionId, sign * FINE.step, numbers.users[focal - 1])
        if (Math.abs(got) < 1) break // the conversation is at its start or its end
        moved += got
        await look(focal, anchor, moved)
      }
    }
  if (!best) throw new Error(`question ${[focals].flat().join(" or ")} could not be framed with room above it`)
  return { ...(await save(c, best.path, best.placed, to)), focal: best.focal }
}

/** Where question `id`'s message starts on screen: it moves with the conversation. */
const topOf = (all, id) => all.find((each) => each.key === `u-${id}`)?.rect[1]

/**
 * Moves the conversation by about `points` (positive: its content moves down, towards its start)
 * with a touchpad pan over it (input.py pan), measured on question `id`, which is on screen.
 * Mutter's scroll units are not points: their ratio is learnt from what each pan did. Returns the
 * points the content moved (less at the conversation's start or end).
 */
async function pan(c, sessionId, points, id) {
  let all = await c.app.ins.elements()
  const area = all.find((each) => each.key === `scroll-${sessionId}`)?.rect
  const start = topOf(all, id)
  if (!area || start === undefined) return 0
  // The middle of the conversation, on screen (32 points of top bar).
  const at = [Math.round(area[0] + area[2] / 2), Math.round(area[1] + area[3] / 2 + 32)]
  let moved = 0
  for (let attempt = 0; attempt < 3 && Math.abs(points - moved) > 2; attempt++) {
    const units = (points - moved) / (c.panRatio ?? 10)
    await c.tool("input.py", "pan", ...at, units.toFixed(3))
    await sleep(500)
    await settled(c, sessionId)
    all = await c.app.ins.elements()
    const now = topOf(all, id)
    if (now === undefined) break
    const step = now - start - moved
    moved = now - start
    if (Math.abs(step) < 1) break
    // Much less than asked once the ratio is known: the conversation reached its start or end.
    if (c.panRatio && Math.abs(step) < Math.abs(units * c.panRatio) / 2) break
    c.panRatio = step / units
  }
  return moved
}

/** How many pixels inside `rect` (points) of a shot differ from its most common colour, with dev/crop.py --busy. */
async function busy(c, path, rect) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), "--busy", path, ...rect.map((v) => String(Math.round(v))), "--scale", String(c.compositor.scale)])
  return Number(stdout.trim())
}

/** The box of what changed between two shots inside `rect` (points), with dev/crop.py --changed; undefined when nothing did. */
async function changes(c, before, after, rect) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), "--changed", before, after, ...rect.map((v) => String(Math.round(v))), "--scale", String(c.compositor.scale)])
  const text = stdout.trim()
  return text === "none" ? undefined : text.split(" ").map(Number)
}

// ---- Messages on screen.

/** The bubble of the question with id `id` as on screen (or the message itself). */
function bubbleOf(all, id) {
  const message = all.find((each) => each.key === `u-${id}`)
  return message && (all.find((each) => each.path.startsWith(`${message.path}/`) && each.key === "bubble") ?? message)
}

/** The elements of question `number`'s reply and the footer under it, as on screen (`numbers`: the session's numbering). */
function replyOf(all, numbers, sessionId, number) {
  const replies = [...numbers.answerOf.entries()].filter(([, n]) => n === number).map(([id]) => id)
  const answer = all.filter((each) => replies.some((id) => (each.key ?? "").startsWith(`t-${id}`)) && each.rect[2] > 0)
  const footer = readFooters(all).find((each) => each.sessionId === sessionId && each.number === number)
  return { answer, footer }
}

/** Question `number`'s bubble, its reply's elements and the footer under the reply, as on screen. */
async function turn(c, all, sessionId, number) {
  const numbers = c.numbering(await c.api.messages(sessionId))
  const question = numbers.users[number - 1]
  const replies = [...numbers.answerOf.entries()].filter(([, n]) => n === number).map(([id]) => id)
  const message = all.find((each) => each.key === `u-${question}`)
  const bubble = message && (all.find((each) => each.path.startsWith(`${message.path}/`) && each.key === "bubble") ?? message)
  const answer = all.filter((each) => replies.some((id) => (each.key ?? "").startsWith(`t-${id}`)) && each.rect[2] > 0)
  const footer = readFooters(all).find((each) => each.sessionId === sessionId && each.number === number)
  return { question, bubble, answer, footer }
}

// ---- The scenes.

/** Clicks square `number` (bringing it into the window first) and waits until the app reads it. */
async function jumpTo(c, sessionId, number) {
  const s = await bring(c, number)
  await c.app.ins.action(s.squares.find((each) => each.number === number).key, "click")
  await settled(c, sessionId)
  await sleep(1500)
  return strip(c)
}

/** The side panel open, leaving the conversation (and the gaps around it) the frame's width. The strip stays in the header. */
async function beside(c) {
  const all = await c.app.ins.elements()
  const panel = all.find((each) => each.key === "side-panel" && each.opacity > 0.5 && each.rect[2] > 0)
  if (!panel) await c.app.ins.action("side-toggle", "click")
  await sleep(1000)
  const window = all.find((each) => each.key === "zoom").rect
  await c.helper.order("resizeSide", { width: window[2] - FRAME.w - 8 })
  await sleep(1200)
  const s = await strip(c)
  if (s.place !== "header") throw new Error(`the strip is not in the header: ${s.place}`)
}

/** The demo session open with the jump to 4: ↩ shows. */
async function stage(c, sessionId) {
  await open(c, sessionId)
  await settled(c, sessionId)
  const s = await jumpTo(c, sessionId, 4)
  if (!s.back.on) throw new Error(`no ↩ after the jump to 4: ${describe(s)}`)
  return s
}

/** Leaves the conversation at its end: the app remembers where a session was read, and the next launch opens it there. */
async function toTheEnd(c, sessionId) {
  const numbers = c.numbering(await c.api.messages(sessionId))
  await c.helper.order("scroll", { sessionId, messageId: numbers.users.at(-1) })
  await settled(c, sessionId)
}

/**
 * The marks, once: the jump to 4 shows which messages the gap hides; the first of them goes
 * orange (its dot shows on the "…"), 5 green, 7 purple. Marks are kept by the app across launches.
 */
async function markDemo(c, sessionId) {
  const s = await stage(c, sessionId)
  const gap = s.entries.find((entry) => entry.kind === "gap" && entry.from > 4)
  if (!gap) throw new Error(`no gap after 4 once the app reads 4: ${describe(s)}`)
  for (const [number, color] of [[gap.from, "orange"], [5, "green"], [7, "purple"]]) {
    await bring(c, number)
    await markSquare(c, number, color)
  }
}

/** The window as it is now, and its element tree at the same moment. Every shot gets its own name: the app's snap never overwrites a file. */
async function capture(c, name) {
  const all = await c.app.ins.elements()
  const path = await snap(c, name)
  return { all, path }
}
const snap = (c, name) => shot(c, `${name}-${(c.snaps = (c.snaps ?? 0) + 1)}`)

/** colorScheme of dev/check/steps.mjs, again when Settings did not open (a shortcut can go unseen). */
async function scheme(c, name) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await colorScheme(c, name)
    } catch (error) {
      if (attempt >= 3) throw error
      console.log(`colour scheme ${name}: ${error.message}; trying again`)
      await c.app.ins.key("Escape").catch(() => {})
      await sleep(1500)
    }
  }
}

/**
 * A real pointer over the middle of `rect` (window points; the screen is 32 points lower:
 * gnome-shell's top bar) for `seconds`, while the caller looks at the window. The promise never
 * rejects, so a fast failure of input.py is not left unhandled: it resolves to the error, and
 * `hovered` throws it once the caller is done.
 */
const hover = (c, rect, seconds) =>
  c.tool("input.py", "hover", Math.round(rect[0] + rect[2] / 2), Math.round(rect[1] + rect[3] / 2 + 32), seconds).then(
    () => null,
    (error) => error,
  )
async function hovered(hovering) {
  const error = await hovering
  if (error) throw new Error(`the pointer could not hover: ${error.message}`)
}

/**
 * Both heroes start the same way: a launch in English to pick the colour scheme by its English
 * name (the app keeps it; closing Settings also puts the conversation back at its end), then a
 * launch in the guide's language, the demo session open and the jump to 4, so both show the same
 * window. The marks are made once, in the first English launch, before the scheme is picked.
 */
async function heroLight(c, language, sessions, dir, files) {
  await c.app.launch({ LANG: "en_US.UTF-8" })
  await markDemo(c, sessions.demo.id)
  await scheme(c, "Light")
  await c.app.launch({ LANG: LANGUAGES[language] })
  const s = await stage(c, sessions.demo.id)
  const { path } = await capture(c, "hero-light")
  files["hero-light.png"] = await crop(c, path, join(dir, "hero-light.png"), [0, 0, 10_000, 10_000])
  return describe(s)
}

async function heroDark(c, language, sessions, dir, files) {
  await c.app.launch({ LANG: "en_US.UTF-8" })
  await scheme(c, "Dark")
  await c.app.launch({ LANG: LANGUAGES[language] })
  const s = await stage(c, sessions.demo.id)
  const { all, path } = await capture(c, "hero-dark")
  files["hero-dark.png"] = await crop(c, path, join(dir, "hero-dark.png"), [0, 0, 10_000, 10_000])
  const footer = readFooters(all).find((each) => each.number === 4)
  await toTheEnd(c, sessions.demo.id)
  return { strip: describe(s), footer: footer?.text }
}

/**
 * jump.png: after the jump to 4, the strip with ↩ and the selected square, and message 4 at the top.
 * When the frame's bottom edge cuts a line there, a frame a few points lower or higher is tried, and
 * then the conversation is moved down a few points at a time while the app still reads 4 (↩ on, 4
 * selected).
 */
async function jump(c, sessionId, dir, files) {
  const s = await stage(c, sessionId)
  if (!s.squares.some((each) => each.selected)) throw new Error(`no square selected after the jump: ${describe(s)}`)
  const { all, path } = await capture(c, "jump")
  const four = await turn(c, all, sessionId, 4)
  if (!four.bubble) throw new Error("question 4 is not on screen after the jump")
  let best = { placed: frame(all, sessionId, [stripRect(s)], [four.bubble.rect]), path, s }
  // A frame a few points lower or higher may already end between two lines.
  for (let step = 1; best.placed.cuts && step <= 24; step++)
    for (const h of [FRAMES.jump.h - step, FRAMES.jump.h + step]) {
      if (!best.placed.cuts) break
      FRAME = { ...FRAMES.jump, h }
      try {
        const placed = frame(all, sessionId, [stripRect(s)], [four.bubble.rect])
        if (!placed.cuts) best = { placed, path, s }
      } catch {} // the strip does not fit in this one
    }
  if (best.placed.cuts) FRAME = FRAMES.jump
  if (best.placed.cuts) console.log(`jump: at the jump: frame cuts ${best.placed.cuts} (${best.placed.cut.join("; ")})`)
  let moved = 0
  for (let step = 0; step < FINE.jumpSteps && best.placed.cuts; step++) {
    const got = await pan(c, sessionId, FINE.jump, four.question)
    if (Math.abs(got) < 1) break
    moved += got
    const now = await strip(c)
    if (!now.back.on || !now.squares.some((each) => each.selected && each.number === 4)) {
      console.log(`jump: moved ${Math.round(moved)} points, the app no longer reads 4 with ↩: ${describe(now)}`)
      break
    }
    const shot = await capture(c, `jump+${Math.round(moved)}`)
    const bubble = bubbleOf(shot.all, four.question)
    if (!bubble) break
    let placed
    try {
      placed = frame(shot.all, sessionId, [stripRect(now)], [bubble.rect])
    } catch (error) {
      console.log(`jump: moved ${Math.round(moved)} points: ${error.message}`)
      continue
    }
    console.log(`jump: moved ${Math.round(moved)} points: frame cuts ${placed.cuts}${placed.cut ? ` (${placed.cut.join("; ")})` : ""}`)
    if (placed.cuts < best.placed.cuts) best = { placed: { ...placed, from: `the jump, moved ${Math.round(moved)} points` }, path: shot.path, s: now }
  }
  files["jump.png"] = await save(c, best.path, best.placed, join(dir, "jump.png"))
  files["jump.png"].strip = describe(best.s)
}

/**
 * A floating box the app drew for `anchor` (the preview card): the outermost box holding the
 * text node `match` finds that sits under the anchor and is not as wide as the window.
 */
function floatingBox(all, anchor, match) {
  const texts = all.filter((each) => typeof each.text === "string" && match(each.text) && each.rect[1] >= anchor[1] + anchor[3] - 1 && each.rect[2] > 0)
  for (const text of texts) {
    const boxes = all.filter((each) => (text.path === each.path || text.path.startsWith(`${each.path}/`)) && each.rect[2] > 0 && each.rect[2] < 500 && each.rect[1] >= anchor[1] + anchor[3] - 1)
    if (boxes.length) return boxes.reduce((big, each) => (each.rect[2] * each.rect[3] > big.rect[2] * big.rect[3] ? each : big)).rect
  }
  return undefined
}

/**
 * preview.png: the pointer over square 7 until its card shows, near the end of the conversation; the
 * window's own snap has no pointer.
 */
async function preview(c, sessionId, language, dir, files) {
  await bring(c, 7)
  await nameMark(c, 7, demoName[language])
  const heading = (text) => /· #7$/.test(text)
  files["preview.png"] = await around(c, sessionId, [8, 9], "preview", async () => {
    const s = await bring(c, 7)
    const seven = s.squares.find((each) => each.number === 7)
    const hovering = hover(c, seven.rect, 6)
    const leave = async () => {
      await hovered(hovering)
      await c.tool("input.py", "move", ...c.compositor.focus)
      await sleep(800)
    }
    const card = await until(async () => floatingBox(await c.app.ins.elements(), seven.rect, heading), 4500, 150)
    if (!card) {
      await leave()
      throw new Error("no preview card over square 7")
    }
    await sleep(700) // the card fades in
    return {
      need: (all) => {
        const box = floatingBox(all, seven.rect, heading) ?? card
        // The card's shadow: a few points around its box.
        return [[box[0] - 6, box[1] - 4, box[2] + 12, box[3] + 12], stripRect(readStripOf(all))]
      },
      undo: leave,
    }
  }, join(dir, "preview.png"))
}

/** reuse.png: question 7 in view, and a right click on its square (purple): "Mark ▸", "Add a name…", "Remove mark", "Use again". */
async function reuse(c, sessionId, dir, files) {
  let rows
  files["reuse.png"] = await around(c, sessionId, 7, "reuse", async () => {
    const s = await bring(c, 7)
    const seven = s.squares.find((each) => each.number === 7)
    const [x, y, w, h] = seven.rect
    await c.tool("input.py", "rclick", Math.round(x + w / 2), Math.round(y + h / 2 + 32))
    const menu = await until(async () => readMenu(await c.app.ins.elements()), 5000)
    if (!menu) throw new Error("square 7's menu did not open")
    const keys = menu.rows.map((row) => row.key)
    for (const key of ["popup-item-mark", "popup-item-name", "popup-item-unmark", "popup-item-reuse"])
      if (!keys.includes(key)) throw new Error(`square 7's menu has no ${key}: ${menu.rows.map((row) => `${row.key} "${row.label}"`).join(", ")}`)
    await sleep(600) // the menu fades in
    return {
      need: (all) => {
        const now = readMenu(all) ?? menu
        rows = now.rows.map((row) => row.label)
        return [[now.rect[0] - 6, now.rect[1] - 4, now.rect[2] + 12, now.rect[3] + 12], stripRect(readStripOf(all))]
      },
      undo: async () => {
        await c.app.ins.key("Escape")
        await sleep(600)
      },
    }
  }, join(dir, "reuse.png"))
  files["reuse.png"].rows = rows
}

/** remember.png: question 6 in view, and a right click on the line of the compaction before it: "Remind the agent of what is marked". */
async function remember(c, sessionId, dir, files) {
  let rows
  FRAME = FRAMES.jump
  files["remember.png"] = await around(c, sessionId, 6, "remember", async () => {
    await bring(c, 6)
    const line = (await strip(c)).entries.find((each) => each.kind === "compaction")
    if (!line) throw new Error("no compaction line in the strip")
    const [x, y, w, h] = line.rect
    await c.tool("input.py", "rclick", Math.round(x + w / 2), Math.round(y + h / 2 + 32))
    const menu = await until(async () => readMenu(await c.app.ins.elements()), 5000)
    const row = menu?.rows.find((each) => each.key === "popup-item-remember")
    if (!row || row.disabled) throw new Error(`the compaction line's menu has no row to use: ${JSON.stringify(menu?.rows)}`)
    await sleep(600) // the menu fades in
    return {
      need: (all) => {
        const now = readMenu(all) ?? menu
        rows = now.rows.map((each) => each.label)
        return [[now.rect[0] - 6, now.rect[1] - 4, now.rect[2] + 12, now.rect[3] + 12], stripRect(readStripOf(all))]
      },
      undo: async () => {
        await c.app.ins.key("Escape")
        await sleep(600)
      },
    }
  }, join(dir, "remember.png")).finally(() => (FRAME = FRAMES.usual))
  files["remember.png"].rows = rows
}

/** marks.png: question 8 (marked orange) in view, and ★ on: the strip shows only the marked messages. */
async function marks(c, sessionId, dir, files) {
  let seen
  files["marks.png"] = await around(c, sessionId, 8, "marks", async () => {
    await c.app.ins.action("star:on", "click")
    const s = await until(async () => {
      const now = await strip(c)
      return now.squares.length && now.squares.every(marked) && !now.entries.some((each) => each.kind === "gap") ? now : null
    }, 5000)
    if (!s) throw new Error(`★ did not leave only the marked squares: ${describe(await strip(c))}`)
    seen = describe(s)
    await sleep(800)
    return {
      need: (all) => [stripRect(readStripOf(all))],
      undo: async () => {
        await c.app.ins.action("star:on", "click").catch(() => {})
        await sleep(800)
      },
    }
  }, join(dir, "marks.png"))
  files["marks.png"].strip = seen
}

/** time.png: an early question (2, else 3) with room above it, its reply and the "↑ #n · time" under it. */
async function time(c, sessionId, dir, files) {
  const numbers = c.numbering(await c.api.messages(sessionId))
  const footers = {}
  files["time.png"] = await around(c, sessionId, [2, 3], "time", async () => ({
    need: (all, focal) => {
      const reply = replyOf(all, numbers, sessionId, focal)
      footers[focal] = reply.footer?.text
      if (!reply.answer.length || !reply.footer) return [[0, 0, FRAME.w, 10_000]] // not on screen: cannot frame
      return [...reply.answer.map((each) => each.rect), reply.footer.rect, stripRect(readStripOf(all))]
    },
  }), join(dir, "time.png"))
  files["time.png"].footer = footers[files["time.png"].focal]
}

/**
 * days.png: the two-day session in its time zone, the pointer on the day line until its help shows.
 * That help is drawn over everything by the app: its box is what
 * changed, under the day line, between a shot before the hover and one during it. The day line
 * stays where it is while the conversation scrolls, so the conversation is then put where the
 * help covers no text or bubble (its end, then each question at the top), and the help shot again.
 */
async function days(c, language, sessions, dir, files) {
  const sid = sessions.days.id
  await c.app.launch({ LANG: LANGUAGES[language], TZ: midnightAt(sessions.days.split) })
  await open(c, sid)
  await beside(c)
  await settled(c, sid)
  await sleep(1500)
  const s = await strip(c)
  const day = s.entries.find((entry) => entry.kind === "day")
  if (!day || !s.entries.some((entry) => entry.kind === "compaction")) throw new Error(`no day line or no compaction line: ${describe(s)}`)
  const numbers = c.numbering(await c.api.messages(sid))
  const starts = [null, ...numbers.users.map((_, index) => index).reverse()]
  // Then from the end again, moved a few points at a time, so the help falls between two lines.
  const positions = [...starts.map((index) => ({ index })), ...Array.from({ length: 28 }, (_, step) => ({ index: numbers.users.length - 1, moved: (step + 2) * 5 }))]
  let best
  for (const { index, moved } of positions) {
    if (index !== null) {
      await c.helper.order("scroll", { sessionId: sid, messageId: numbers.users[index] })
      await settled(c, sid)
      await sleep(1000)
    }
    if (moved) await pan(c, sid, moved, numbers.users[index])
    const where = index === null ? "the end" : `question ${index + 1} at the top${moved ? `, moved ${moved} points` : ""}`
    const shown = await showHelp(c, day)
    if (!shown) {
      console.log(`days: ${where}: the help did not show`)
      continue
    }
    // What the help covers under the header, in the shot before it showed: plain background, or
    // something drawn (text rects are as wide as the column, so the pixels tell).
    const header = shown.all.find((each) => each.key === "session-header").rect
    const top = Math.max(header[1] + header[3] + 1, shown.tip[1] - 4)
    const under = [shown.tip[0] - 4, top, shown.tip[2] + 8, shown.tip[1] + shown.tip[3] + 4 - top]
    const inked = under[3] > 0 ? await busy(c, shown.before, under) : 0
    const covered = inked ? conversationLines(shown.all).filter((each) => each.path.includes(`scroll-${sid}`) && overlaps(each.rect, under)) : []
    if (inked && !covered.length) covered.push({ key: "drawing", text: `${inked} pixels`, rect: under })
    let placed
    try {
      placed = frame(shown.all, sid, [shown.tip, stripRect(s)], [])
    } catch (error) {
      console.log(`days: ${where}: ${error.message}`)
      continue
    }
    const score = covered.length + placed.cuts
    console.log(`days: ${where}: help over ${covered.length} text(s)${covered.length ? ` (${covered.map((each) => `${each.key ?? each.role} ${JSON.stringify((each.text ?? "").slice(0, 24))} ${each.rect.map(Math.round)} opacity ${each.opacity}`).join("; ")})` : ""}, frame cuts ${placed.cuts}${placed.cut ? ` (${placed.cut.join("; ")})` : ""}`)
    if (!best || score < best.score) best = { score, covered: covered.length, placed: { ...placed, from: where }, path: shown.path, tip: shown.tip }
    if (score === 0) break
  }
  if (!best) throw new Error(`the day line's help "${day.help}" did not show beside the day line`)
  files["days.png"] = await save(c, best.path, best.placed, join(dir, "days.png"))
  Object.assign(files["days.png"], { strip: describe(s), help: day.help, tip: best.tip.map(Math.round), coveredTexts: best.covered })
  if (best.covered) files["days.png"].cuts += best.covered
}

/** The pointer on the day line: a shot before and during the hover, and the help's box from what changed; undefined when it did not show. */
async function showHelp(c, day) {
  const before = await snap(c, "days-before")
  const [x, y, w, h] = day.rect
  // Where the help can be: under the day line (which may change on hover too), as wide as it needs.
  const around = [x - 200, y + h, 400, 80]
  const hovering = hover(c, day.rect, 7)
  try {
    for (const wait of [2500, 1500, 1500]) {
      await sleep(wait)
      const taken = await capture(c, "days")
      const tip = await changes(c, before, taken.path, around)
      if (tip && tip[2] > 10 && tip[3] > 10) return { ...taken, tip, before }
    }
    return undefined
  } finally {
    await hovered(hovering)
    await c.tool("input.py", "move", ...c.compositor.focus)
    await sleep(500)
  }
}

/** The words of Settings as the app shows them: its button, the tabs of its left column and what the shortcuts page lists for Waypoints. */
async function readLabels(c) {
  const elements = () => c.app.ins.elements()
  let all = await elements()
  // OpenCode Desktop 2.6.1 has a gear in the top bar (`nav-settings`); 2.6.4 has none: Ctrl+, opens Settings in both.
  let settings = all.find((each) => each.key === "nav-settings")
  // The app may come back with Settings open from the last launch, and the button then closes it: press again.
  for (let attempt = 0; attempt < 3; attempt++) {
    if (settings) await c.app.ins.action("nav-settings", "click")
    else await c.tool("input.py", "key", "ffe3", "2c")
    if (await until(async () => (await elements()).find((each) => each.key === "settings-page"), 5000)) break
  }
  all = await elements()
  settings ??= all.find((each) => each.key === "settings" && each.role === "region")
  const tabs = all.filter((each) => (each.key ?? "").startsWith("settings-nav-") && each.role === "tab").sort((a, b) => a.rect[1] - b.rect[1])
  const heading = all
    .filter((each) => typeof each.text === "string" && each.text.trim() && each.path.includes("settings") && each.rect[1] > 40 && each.rect[1] < 120)
    .sort((a, b) => a.rect[1] - b.rect[1] || a.rect[0] - b.rect[0])
    .map((each) => each.text)
  // The page that binds keys: the tab whose key names keys or shortcuts. Does it list the plugin's commands?
  const keysTab = tabs.find((each) => /key|shortcut/i.test(each.key))
  let commands = []
  if (keysTab) {
    await c.app.ins.action(keysTab.key, "click")
    await sleep(1200)
    commands = [...new Set((await elements()).flatMap((each) => [each.text, each.label]).filter((text) => typeof text === "string" && /^Waypoints:/.test(text)))]
  }
  await c.app.ins.key("Escape")
  await sleep(800)
  return {
    settings: { label: settings?.label ?? null, help: settings?.help ?? null },
    heading,
    tabs: tabs.map((each) => `${each.key.slice("settings-nav-".length)}=${each.label}`),
    keysTab: keysTab ? keysTab.label : null,
    commandsOnKeysPage: commands,
  }
}

/**
 * One disposable profile: the demo and two-day sessions in `language`, the app in that language,
 * the heroes in a high window and the feature pictures in lower ones (two compositors, one
 * after the other, both at scale 2); then, with `labels`, the app's words in every language. Each
 * language gets its own profile, so the app shows no tab of another language. The pictures go to
 * a folder next to <lang>/ that replaces it only once the whole language succeeded, the profile's
 * own checks included: a language that fails part way leaves its old pictures untouched.
 */
async function run(language, opts, report, labels) {
  const final = join(opts.out, language)
  const dir = join(opts.out, `.${language}.partial`)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const files = (report.files[language] = {})
  try {
    await take(language, opts, report, labels, dir, files)
  } catch (error) {
    // A failure to clean up must not hide the error, nor its profileCheck tag.
    try {
      rmSync(dir, { recursive: true, force: true })
    } catch {}
    throw error
  }
  if (opts.picture) {
    mkdirSync(final, { recursive: true })
    copyFileSync(join(dir, `${opts.picture}.png`), join(final, `${opts.picture}.png`))
    for (const name of Object.keys(files)) if (name !== `${opts.picture}.png`) delete files[name]
    return rmSync(dir, { recursive: true, force: true })
  }
  // The picture of the terminal is not taken here: it stays.
  const terminal = join(final, "terminal.png")
  if (existsSync(terminal)) copyFileSync(terminal, join(dir, "terminal.png"))
  rmSync(final, { recursive: true, force: true })
  renameSync(dir, final)
}

async function take(language, opts, report, labels, dir, files) {
  await inProfile(
    async (profile) => {
      const mock = await startMock(profile.ports.mock)
      try {
        let compositor = await startCompositor(profile, DESK)
        await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
        const api = apiClient(profile)
        const helper = helperChannel(profile.root)
        const shots = join(profile.root, "shots")
        mkdirSync(shots, { recursive: true })
        const c = { profile, api, helper, shots, numbering }
        const use = (each) => {
          c.compositor = compositor = each
          c.tool = (...args) => tool(profile, each, ...args)
        }
        use(compositor)
        console.log(`${language}: seeding the sample sessions…`)
        const [demoSession, daysSession] = await Promise.all([seedDemo(api, profile, language), seedDays(api, profile, language)])
        const sessions = { demo: demoSession, days: daysSession }
        const plugins = pluginsFolder(profile, helper, true)
        // The app's clock: the sample session starts at 10:42 local time.
        const tz = clockAt(demoSession.started, CLOCK)
        c.app = createApp(profile, compositor, helper, { plugins, tz })
        try {
          try {
            const light = await heroLight(c, language, sessions, dir, files)
            const dark = await heroDark(c, language, sessions, dir, files)
            console.log(`${language}: heroes: strip light ${light}; dark ${dark.strip}; footer ${JSON.stringify(dark.footer)}`)
            if (labels)
              for (const [code, lang] of Object.entries(LANGUAGES)) {
                await c.app.launch({ LANG: lang })
                report.labels[code] = await readLabels(c)
                console.log(`labels ${code} (LANG=${lang}): ${JSON.stringify(report.labels[code])}`)
              }
            // The lower windows: another compositor each (the app keeps the dark scheme and the marks).
            const low = async (spec) => {
              await c.app.stop()
              await compositor.stop()
              use(await startCompositor(profile, spec))
              c.app = createApp(profile, compositor, helper, { plugins, tz })
              await c.app.launch({ LANG: LANGUAGES[language] })
              await open(c, sessions.demo.id)
              await beside(c)
            }
            if (!opts.picture) {
              FRAME = FRAMES.jump
              try {
                await low(JUMP)
                await jump(c, sessions.demo.id, dir, files)
                await toTheEnd(c, sessions.demo.id)
              } finally {
                FRAME = FRAMES.usual
              }
            }
            await low(TALL)
            const scenes = {
              time: () => time(c, sessions.demo.id, dir, files),
              reuse: () => reuse(c, sessions.demo.id, dir, files),
              remember: () => remember(c, sessions.demo.id, dir, files),
              marks: () => marks(c, sessions.demo.id, dir, files),
              preview: () => preview(c, sessions.demo.id, language, dir, files),
              days: () => days(c, language, sessions, dir, files),
            }
            for (const name of opts.picture ? [opts.picture] : PICTURES) await scenes[name]()
          } catch (error) {
            // What the window showed when it went wrong, kept outside the checkout so that it never
            // lands among the published pictures (the profile itself is deleted).
            await shot(c, "failed")
              .then((path) => {
                mkdirSync(FAILED_SHOTS, { recursive: true })
                const kept = join(FAILED_SHOTS, `${language}-failed.png`)
                copyFileSync(path, kept)
                console.error(`failed shot: ${kept}`)
              })
              .catch(() => {})
            console.error(`state: ${JSON.stringify(await c.helper.order("state").catch((caught) => caught.message))}`)
            throw error
          }
          for (const [name, file] of Object.entries(files)) console.log(`${language}/${name}: ${JSON.stringify(file)}`)
        } finally {
          await c.app.stop()
        }
      } finally {
        await new Promise((done) => mock.close(done))
      }
    },
    { keep: opts.keep },
  )
}

async function main() {
  const opts = parse(process.argv.slice(2))
  mkdirSync(opts.out, { recursive: true })
  const report = { files: {}, labels: {} }
  const failed = []
  for (const [index, language] of opts.only.entries()) {
    const started = Date.now()
    try {
      await run(language, opts, report, opts.labels && index === 0)
      console.log(`${language}: done in ${Math.round((Date.now() - started) / 1000)} s`)
    } catch (error) {
      console.error(`${language}: ERROR ${error.message}`)
      failed.push(language)
      // A profile that could not be kept apart (made, deleted, or the real profile changed): no
      // further profile starts. A scene that failed lets the next language run.
      if (error?.profileCheck) {
        const rest = opts.only.slice(index + 1)
        console.error(`stopping: the profile check failed${rest.length ? `; not run: ${rest.join(", ")}` : ""}`)
        break
      }
    }
  }
  // The guides' limits: a picture over them is written, and reported.
  const over = []
  for (const [language, files] of Object.entries(report.files))
    for (const [name, file] of Object.entries(files)) if (file.bytes > (name.startsWith("hero-") ? LIMIT.hero : LIMIT.crop)) over.push(`${language}/${name} ${file.kb} KB`)
  console.log(`\n${"picture".padEnd(22)} ${"size".padEnd(10)} KB`)
  for (const [language, files] of Object.entries(report.files))
    for (const [name, file] of Object.entries(files)) console.log(`${`${language}/${name}`.padEnd(22)} ${file.size.padEnd(10)} ${file.kb}`)
  const cut = []
  for (const [language, files] of Object.entries(report.files)) for (const [name, file] of Object.entries(files)) if (file.cuts) cut.push(`${language}/${name} (${file.cuts})`)
  if (cut.length) console.error(`frames that cut a line of text, a bubble or (days) put the help over text: ${cut.join(", ")}`)
  if (over.length) console.error(`over the limit (crop ${LIMIT.crop / 1024} KB, hero ${LIMIT.hero / 1024} KB): ${over.join(", ")}`)
  if (failed.length) console.error(`failed: ${failed.join(", ")}`)
  if (failed.length || over.length || cut.length) process.exitCode = 1
}

try {
  await main()
} catch (error) {
  console.error(`ERROR ${error.message}`)
  process.exitCode = 1
}
