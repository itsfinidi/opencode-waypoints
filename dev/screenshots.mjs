// Takes the pictures of the guides in the real OpenCode Desktop 2.6, headless, one disposable
// profile (dev/real/) per language, with the app in that language and drawn at scale 2 (a
// scale-2 virtual monitor: two pixels per point). For each language it writes docs/screenshots/<lang>/:
//   hero-dark.png, hero-light.png  the whole window (1400×868 points): the made-up session of
//                dev/demo.mjs, a mark the gap hides, two marks in view, a jump to the 4th question
//                (↩) and "↑ #n · time" under the replies, in the dark and light theme
// and six feature pictures, in frames of 600×400 points (1200×800 pixels; jump.png 780×520), cut from the left of
// a window whose side panel leaves the conversation 600 points, so the frame holds the conversation
// and the strip beside its text whole, without the header.
// Each shows another part of the conversation:
//   jump.png     after the jump to 4: ↩, the square being read, and message 4 at the top
//   time.png     an early question (2, else 3) with its reply and the "↑ #n · time" under it
//   reuse.png    question 7 and its square's menu: "Mark ▸", "Add a name…", "Remove mark", "Use again"
//   marks.png    question 8 (marked orange) and ★ on: the strip shows only the marked messages
//   preview.png  the end of the conversation and the preview card of question 7, whose mark has a name,
//                next to the strip
//   days.png     the two-day session: the strip's day and compaction lines and the day line's help,
//                over a part of the conversation where the help covers no text
// Every frame is placed from the rects of the app's own elements and message numbers, never fixed
// coordinates: a message's question starts below the frame's top edge with some room, no edge
// cuts a line of text or a bubble, and the "↓" button is never in a frame. When no position at a
// message boundary gives such a frame, the conversation is moved a few points at a time with a
// touchpad pan until one does. A frame that still cuts is reported, and the run exits with 1.
// With --labels it also reads, in each of the app's nine languages, the words of the app that the
// guides quote (the Settings button and the tabs of Settings) and prints them as JSON.
//
// Usage: node dev/screenshots.mjs [--out DIR] [--only LANG[,LANG...]] [--labels] [--keep]
//   --out DIR   Where the <lang>/ folders go. Default: docs/screenshots.
//   --only      Only these languages (en es fr de it br zh ja ko). Default: all nine, one after another.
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
 * 600 points of the frame: a window that narrow would use the app's narrow layout, where the strip
 * goes to the window's edge. In jump.png the jumped-to
 * message sits at the very top of the conversation and the strip below its middle: its frame is
 * larger, in the same proportion, so both fit. The windows are taller than the frame, which leaves
 * it room to move between lines.
 */
const DESK = { size: "2800x1800", scale: 2 }
const JUMP = { size: "2800x1784", scale: 2, name: "jump" }
const TALL = { size: "2800x2024", scale: 2, name: "tall" }
/** Room above a question's bubble at the frame's top edge, in points. */
const ROOM = 16
/** The frame of the feature pictures, in points, and the one of jump.png. */
const FRAMES = { usual: { w: 600, h: 400 }, jump: { w: 780, h: 520 } }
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
    else if (argv[i] === "--labels") opts.labels = true
    else if (argv[i] === "--keep") opts.keep = true
    else throw new Error(`Unknown option ${argv[i]}. See the top of dev/screenshots.mjs.`)
  }
  const unknown = opts.only.filter((language) => !LANGUAGES[language])
  if (unknown.length || !opts.only.length) throw new Error(`--only takes some of ${Object.keys(LANGUAGES).join(",")}${unknown.length ? `, not ${unknown.join(",")}` : ""}`)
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
 * The frame of a feature picture: FRAME.w wide from the window's left edge (the strip and the
 * whole conversation column, `beside` the side panel), FRAME.h high, holding every rect of `need` whole. It stays inside
 * the conversation's scroll area (no header, no composer) and above the round "↓" button the app
 * shows when the conversation is not at its end, and among the heights that hold `need` it
 * takes one whose top and bottom edges cut the fewest texts and bubbles, then the one nearest to
 * `prefer` ("top": `need` near the frame's top; "center": in its middle; "bottom": near its bottom).
 */
function frame(all, sessionId, need, prefer = "center") {
  const window = all.find((each) => each.key === "zoom")?.rect
  if (!window) throw new Error("no window rect (zoom)")
  const x = window[0]
  const want = union(...need)
  // The conversation scrolls under the session's header.
  const header = all.find((each) => each.key === "session-header")?.rect
  const under = header ? header[1] + header[3] : 0
  const whole = all.find((each) => each.key === `scroll-${sessionId}`)?.rect
  const scroll = whole && [whole[0], Math.max(whole[1], under), whole[2], whole[1] + whole[3] - Math.max(whole[1], under)]
  // The "↓" button (its key is jump-latest), shown while the conversation is not at its end.
  const down = scroll && all.find((each) => each.key === "jump-latest" && each.rect[2] > 0 && each.opacity !== 0)
  const above = down && [scroll[0], scroll[1], scroll[2], down.rect[1] - scroll[1]]
  if (!scroll) throw new Error(`no conversation of ${sessionId} on screen`)
  // The "↓" button is never in a frame: while it shows, the frame ends above it.
  const areas = [above || scroll]
  const lines = conversationLines(all, x, x + FRAME.w)
  // A text or bubble across an edge is a cut; so is one touching it within 3 points, unless the
  // scene asked for it (it is inside `need`: a bubble the app puts flush under the tabs).
  const through = (each, edge) => each.rect[1] < edge - 1 && each.rect[1] + each.rect[3] > edge + 1
  const touching = (each, edge) => each.rect[1] < edge + 3 && each.rect[1] + each.rect[3] > edge - 3
  const asked = (each) => need.some((r) => r && each.rect[1] >= r[1] - 0.5 && each.rect[1] + each.rect[3] <= r[1] + r[3] + 0.5 && each.rect[0] >= r[0] - 0.5 && each.rect[0] + each.rect[2] <= r[0] + r[2] + 0.5)
  const cutAt = (edge) => lines.filter((each) => through(each, edge) || (!asked(each) && touching(each, edge)))
  const cuts = (edge) => cutAt(edge).length
  // Some room around `need` when there is some; else `need` may touch the frame's edge.
  for (const [area, room] of areas.flatMap((each) => [[each, 4], [each, 0]])) {
    const lo = Math.ceil(Math.max(area[1], want[1] + want[3] + room - FRAME.h))
    const hi = Math.floor(Math.min(area[1] + area[3] - FRAME.h, want[1] - room))
    if (lo > hi) continue
    const preferred = prefer === "top" ? want[1] - 16 : prefer === "bottom" ? want[1] + want[3] + 16 - FRAME.h : want[1] + want[3] / 2 - FRAME.h / 2
    let best
    for (let y = lo; y <= hi; y++) {
      const score = [cuts(y) + cuts(y + FRAME.h), Math.abs(y - preferred)]
      if (!best || score[0] < best.score[0] || (score[0] === best.score[0] && score[1] < best.score[1])) best = { y, score }
    }
    const cut = [...cutAt(best.y), ...cutAt(best.y + FRAME.h)].map((each) => `${each.key ?? each.role} ${JSON.stringify((each.text ?? "").slice(0, 24))} y ${Math.round(each.rect[1])}–${Math.round(each.rect[1] + each.rect[3])}`)
    return { rect: [x, best.y, FRAME.w, FRAME.h], cuts: best.score[0], ...(cut.length ? { cut } : {}), inside: area === above ? "conversation above ↓" : "conversation" }
  }
  throw new Error(`${Math.round(want[2])}×${Math.round(want[3])} points at y ${Math.round(want[1])} do not fit a ${FRAME.w}×${FRAME.h} frame in the conversation`)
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
/** A feature picture: the frame around `need` in the shot `path` taken with the tree `all`. */
async function framed(c, path, all, sessionId, need, prefer, to) {
  return save(c, path, frame(all, sessionId, need, prefer), to)
}
async function save(c, path, placed, to) {
  const file = await crop(c, path, to, placed.rect)
  return { ...file, frame: placed.rect.map(Math.round), cuts: placed.cuts, ...(placed.cut ? { cut: placed.cut } : {}), inside: placed.inside, ...(placed.from ? { from: placed.from } : {}) }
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
async function around(c, sessionId, focals, name, prefer, scene, to) {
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
        placed = frame(all, sessionId, [roomAbove(bubble.rect), ...staged.need(all, focal)], prefer)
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

/** The side panel open, leaving the conversation (and the gaps around it) the frame's width. */
async function beside(c) {
  const all = await c.app.ins.elements()
  const panel = all.find((each) => each.key === "side-panel" && each.opacity > 0.5 && each.rect[2] > 0)
  if (!panel) await c.app.ins.action("side-toggle", "click")
  await sleep(1000)
  const window = all.find((each) => each.key === "zoom").rect
  await c.helper.order("resizeSide", { width: window[2] - FRAME.w - 8 })
  await sleep(1200)
  const s = await strip(c)
  if (s.place !== "conversation") throw new Error(`the strip is not beside the conversation: ${s.place}`)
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
 * The jump puts message 4 flush at the top of the conversation, so the frame cannot move. When its
 * bottom edge cuts a line there, the conversation is moved down a few points at a time while the
 * app still reads 4 (↩ on, 4 selected), which lets the frame slide down to a clean place.
 */
async function jump(c, sessionId, dir, files) {
  const s = await stage(c, sessionId)
  if (!s.squares.some((each) => each.selected)) throw new Error(`no square selected after the jump: ${describe(s)}`)
  const { all, path } = await capture(c, "jump")
  const four = await turn(c, all, sessionId, 4)
  if (!four.bubble) throw new Error("question 4 is not on screen after the jump")
  let best = { placed: frame(all, sessionId, [stripRect(s), four.bubble.rect], "top"), path, s }
  // A frame a few points lower or higher may already end between two lines.
  for (let step = 1; best.placed.cuts && step <= 24; step++)
    for (const h of [FRAMES.jump.h - step, FRAMES.jump.h + step]) {
      if (!best.placed.cuts) break
      FRAME = { ...FRAMES.jump, h }
      try {
        const placed = frame(all, sessionId, [stripRect(s), four.bubble.rect], "top")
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
      placed = frame(shot.all, sessionId, [stripRect(now), bubble.rect], "top")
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
 * text node `match` finds that sits right of the anchor and is not as wide as the window.
 */
function floatingBox(all, anchor, match) {
  const texts = all.filter((each) => typeof each.text === "string" && match(each.text) && each.rect[0] >= anchor[0] + anchor[2] - 1 && each.rect[2] > 0)
  for (const text of texts) {
    const boxes = all.filter((each) => (text.path === each.path || text.path.startsWith(`${each.path}/`)) && each.rect[2] > 0 && each.rect[2] < 500 && each.rect[0] >= anchor[0] + anchor[2] - 1)
    if (boxes.length) return boxes.reduce((big, each) => (each.rect[2] * each.rect[3] > big.rect[2] * big.rect[3] ? each : big)).rect
  }
  return undefined
}

/** preview.png: the pointer over square 7 until its card shows; the window's own snap has no pointer. */
async function preview(c, sessionId, language, dir, files) {
  await bring(c, 7)
  await nameMark(c, 7, demoName[language])
  await toTheEnd(c, sessionId)
  const s = await bring(c, 7)
  const seven = s.squares.find((each) => each.number === 7)
  const hovering = hover(c, seven.rect, 6)
  try {
    const card = await until(async () => floatingBox(await c.app.ins.elements(), seven.rect, (text) => /· #7$/.test(text)), 4500, 150)
    if (!card) throw new Error("no preview card over square 7")
    await sleep(700) // the card fades in
    const { all, path } = await capture(c, "preview")
    const box = floatingBox(all, seven.rect, (text) => /· #7$/.test(text)) ?? card
    // The card's shadow: a few points around its box.
    const shadow = [box[0] - 6, box[1] - 4, box[2] + 12, box[3] + 12]
    files["preview.png"] = await framed(c, path, all, sessionId, [shadow, stripRect(s)], "center", join(dir, "preview.png"))
  } finally {
    await hovered(hovering)
  }
  await c.tool("input.py", "move", ...c.compositor.focus)
  await sleep(800)
}

/** reuse.png: question 7 in view, and a right click on its square (purple): "Mark ▸", "Add a name…", "Remove mark", "Use again". */
async function reuse(c, sessionId, dir, files) {
  let rows
  files["reuse.png"] = await around(c, sessionId, 7, "reuse", "center", async () => {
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

/** marks.png: question 8 (marked orange) in view, and ★ on: the strip shows only the marked messages. */
async function marks(c, sessionId, dir, files) {
  let seen
  files["marks.png"] = await around(c, sessionId, 8, "marks", "center", async () => {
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
  files["time.png"] = await around(c, sessionId, [2, 3], "time", "top", async () => ({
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
 * That help is the app's own tooltip, which its element tree does not list: its box is what
 * changed, next to the day line, between a shot before the hover and one during it. The day line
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
  // Then from the end again, moved a few points at a time: the text is right beside the strip, so
  // the help fits only between two lines of it.
  const positions = [...starts.map((index) => ({ index })), ...Array.from({ length: 12 }, (_, step) => ({ index: numbers.users.length - 1, moved: (step + 1) * 14 }))]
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
    // What the help covers, in the shot before it showed: plain background, or something drawn
    // (text rects are as wide as the column, so the pixels tell; the strip's column is left out, on the help's other side).
    // The conversation's scroll bar and the panel's border are no text: the check stops at the bar.
    const bar = shown.all.find((each) => each.key === "scroll-bar" && each.path.includes(`scroll-${sid}`) && each.rect[2] > 0)?.rect
    const from = Math.max(s.column[0] + s.column[2], shown.tip[0] - 4)
    const right = Math.min(bar ? bar[0] : Infinity, shown.tip[0] + shown.tip[2] + 4)
    const under = [from, shown.tip[1] - 4, Math.max(0, right - from), shown.tip[3] + 8]
    const inked = under[2] > 0 && under[3] > 0 ? await busy(c, shown.before, under) : 0
    const covered = inked ? conversationLines(shown.all).filter((each) => each.rect[0] >= s.column[0] + s.column[2] && overlaps(each.rect, under)) : []
    if (inked && !covered.length) covered.push({ key: "drawing", text: `${inked} pixels`, rect: under })
    let placed
    try {
      placed = frame(shown.all, sid, [shown.tip, stripRect(s)], "center")
    } catch (error) {
      console.log(`days: ${where}: ${error.message}`)
      continue
    }
    const score = covered.length + placed.cuts
    console.log(`days: ${where}: help over ${covered.length} text(s)${covered.length ? ` (${covered.map((each) => `${each.key ?? each.role} ${JSON.stringify((each.text ?? "").slice(0, 24))} ${each.rect.map(Math.round)} opacity ${each.opacity}`).join("; ")})` : ""}, frame cuts ${placed.cuts}`)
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
  // Where the help can be: right of the day line (which may change on hover too), a few lines high.
  const around = [x + w, y - 40, 400, h + 80]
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
            FRAME = FRAMES.jump
            try {
              await low(JUMP)
              await jump(c, sessions.demo.id, dir, files)
              await toTheEnd(c, sessions.demo.id)
            } finally {
              FRAME = FRAMES.usual
            }
            await low(TALL)
            await time(c, sessions.demo.id, dir, files)
            await reuse(c, sessions.demo.id, dir, files)
            await marks(c, sessions.demo.id, dir, files)
            // The end of the conversation, where the app shows no "↓" button.
            await toTheEnd(c, sessions.demo.id)
            await preview(c, sessions.demo.id, language, dir, files)
            await days(c, language, sessions, dir, files)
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
