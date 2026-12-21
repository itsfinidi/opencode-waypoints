// Takes the pictures of the guides in the real OpenCode Desktop 2.6, headless, one disposable
// profile (dev/real/) per language, with the app in that language and drawn at scale 2 (a
// scale-2 virtual monitor: two pixels per point). For each language it writes docs/screenshots/<lang>/:
//   hero-dark.png, hero-light.png  the whole window (1400×868 points): the made-up session of
//                dev/demo.mjs, a mark the gap hides, two marks in view, a jump to the 4th question
//                (↩) and "↑ #n · time" under the replies, in the dark and light theme
// and six feature pictures, all one frame of 600×400 points (1200×800 pixels), cut from a window
// 600 points wide so the frame holds the conversation and the strip whole, without the top bar:
//   jump.png     after the jump to 4: ↩, the square being read, and message 4 at the top
//   preview.png  the preview card of question 7 next to the strip, over the conversation
//   marks.png    ★ on: the strip shows only the marked messages
//   time.png     the last question, its reply and the "↑ #10 · time" under it
//   reuse.png    a marked square's menu: "Mark ▸", "Remove mark", "Use again"
//   days.png     the two-day session: the strip's day and compaction lines and the day line's help
// Every frame is placed from the rects of the app's own elements, never fixed coordinates, with
// its top and bottom edges between lines of text wherever the window allows.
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
// Each language gets its own profile, and each profile downloads the app's browser engine
// (about 600 MB) on its first launch. Pictures are cut and optimized by dev/crop.py (Pillow).
//
// Only sample text reaches the pictures: the sessions are seeded from dev/demo.mjs and answered
// by the fake model provider. The profile is always closed and deleted, and the real OpenCode
// profile is compared before and after.
import { execFile } from "node:child_process"
import { copyFileSync, mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { apiClient, createApp, midnightAt, numbering, pluginsFolder } from "./check.mjs"
import { helperChannel, readFooters, readMenu } from "./check/drive.mjs"
import { bring, colorScheme, markSquare, open, settled, shot, strip } from "./check/steps.mjs"
import { demo, demoDays } from "./demo.mjs"
import { start as startMock } from "./mock-provider.mjs"
import { inProfile, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { CLI } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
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
 * The two monitors, in pixels at scale 2: the heroes' window is 1400×868 points; the feature
 * pictures' window is 600×676 points, narrow enough that the conversation sits next to the strip
 * and short enough that the strip (centred in the window) and the top of the conversation fit in
 * one frame. At 600 points the app uses its narrow layout (Session, Changes… tabs above the
 * conversation); the frame starts below them.
 */
const DESK = { size: "2800x1800", scale: 2 }
const NARROW = { size: "1200x1416", scale: 2, name: "narrow" }
/** The frame of every feature picture, in points. */
const FRAME = { w: 600, h: 400 }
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
 * The frame of a feature picture: FRAME.w wide at the window's right edge (the strip and the
 * whole conversation column), FRAME.h high, holding every rect of `need` whole. It stays inside
 * the conversation's scroll area when it can (no tabs, no composer, above the round "↓" button the
 * app shows when the conversation is not at its end), and among the heights that hold `need` it
 * takes one whose top and bottom edges cut the fewest texts and bubbles, then the one nearest to
 * `prefer` ("top": `need` near the frame's top; "center": in its middle; "bottom": near its bottom).
 */
function frame(all, sessionId, need, prefer = "center") {
  const window = all.find((each) => each.key === "zoom")?.rect
  if (!window) throw new Error("no window rect (zoom)")
  const x = window[0] + window[2] - FRAME.w
  const want = union(...need)
  const scroll = all.find((each) => each.key === `scroll-${sessionId}`)?.rect
  // The "↓" button: a small button centred low in the scroll area.
  const down =
    scroll &&
    all.find((each) => each.role === "button" && each.rect[2] > 0 && each.rect[2] <= 48 && each.rect[3] <= 48 && Math.abs(each.rect[0] + each.rect[2] / 2 - (scroll[0] + scroll[2] / 2)) < 30 && each.rect[1] > scroll[1] + scroll[3] - 80 && each.rect[1] < scroll[1] + scroll[3] && each.opacity !== 0)
  const above = down && [scroll[0], scroll[1], scroll[2], down.rect[1] - scroll[1]]
  const areas = [above, scroll, window].filter(Boolean)
  const lines = all.filter((each) => ((typeof each.text === "string" && each.text.trim()) || each.key === "bubble") && each.rect[2] > 0 && each.rect[3] > 0 && each.opacity !== 0 && each.rect[0] < x + FRAME.w && each.rect[0] + each.rect[2] > x)
  const cuts = (edge) => lines.filter((each) => each.rect[1] < edge - 1 && each.rect[1] + each.rect[3] > edge + 1).length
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
    return { rect: [x, best.y, FRAME.w, FRAME.h], cuts: best.score[0], inside: area === above ? "conversation above ↓" : area === scroll ? "conversation" : "window" }
  }
  throw new Error(`${Math.round(want[2])}×${Math.round(want[3])} points do not fit a ${FRAME.w}×${FRAME.h} frame in the window`)
}

/** Runs dev/crop.py: `rect` (points) of `from`, grown by `pad`, saved optimized as `to`. */
async function crop(c, from, to, rect, pad = 0) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), from, to, ...rect.map((v) => String(Math.round(v))), "--pad", String(pad), "--scale", String(c.compositor.scale)])
  const [size, bytes, ...kind] = stdout.trim().split(" ")
  return { size, kb: Math.round(Number(bytes) / 102.4) / 10, bytes: Number(bytes), kind: kind.join(" ") }
}
/** A feature picture: the frame around `need` in the shot `path` taken with the tree `all`. */
async function framed(c, path, all, sessionId, need, prefer, to) {
  const placed = frame(all, sessionId, need, prefer)
  const file = await crop(c, path, to, placed.rect)
  return { ...file, frame: placed.rect.map(Math.round), cuts: placed.cuts, inside: placed.inside }
}

/** The box of what changed between two shots inside `rect` (points), with dev/crop.py --changed; undefined when nothing did. */
async function changes(c, before, after, rect) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), "--changed", before, after, ...rect.map((v) => String(Math.round(v))), "--scale", String(c.compositor.scale)])
  const text = stdout.trim()
  return text === "none" ? undefined : text.split(" ").map(Number)
}

// ---- Messages on screen.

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

/** The window as it is now, and its element tree at the same moment. */
async function capture(c, name) {
  const all = await c.app.ins.elements()
  const path = await shot(c, name)
  return { all, path }
}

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

/** A real pointer over the middle of `rect` (window points; the screen is 32 points lower: gnome-shell's top bar) for `seconds`. */
const hover = (c, rect, seconds) => c.tool("input.py", "hover", Math.round(rect[0] + rect[2] / 2), Math.round(rect[1] + rect[3] / 2 + 32), seconds)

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

/** jump.png: after the jump to 4, the strip with ↩ and the selected square, and message 4 at the top. */
async function jump(c, sessionId, dir, files) {
  const s = await stage(c, sessionId)
  if (!s.squares.some((each) => each.selected)) throw new Error(`no square selected after the jump: ${describe(s)}`)
  const { all, path } = await capture(c, "jump")
  const four = await turn(c, all, sessionId, 4)
  if (!four.bubble) throw new Error("question 4 is not on screen after the jump")
  files["jump.png"] = await framed(c, path, all, sessionId, [stripRect(s), four.bubble.rect], "top", join(dir, "jump.png"))
  files["jump.png"].strip = describe(s)
}

/**
 * A floating box the app drew for `anchor` (the preview card): the outermost box holding the
 * text node `match` finds that sits left of the anchor and is not as wide as the window.
 */
function floatingBox(all, anchor, match) {
  const texts = all.filter((each) => typeof each.text === "string" && match(each.text) && each.rect[0] + each.rect[2] <= anchor[0] + 1 && each.rect[2] > 0)
  for (const text of texts) {
    const boxes = all.filter((each) => (text.path === each.path || text.path.startsWith(`${each.path}/`)) && each.rect[2] > 0 && each.rect[2] < 500 && each.rect[0] + each.rect[2] <= anchor[0] + 1)
    if (boxes.length) return boxes.reduce((big, each) => (each.rect[2] * each.rect[3] > big.rect[2] * big.rect[3] ? each : big)).rect
  }
  return undefined
}

/** preview.png: the pointer over square 7 until its card shows; the window's own snap has no pointer. */
async function preview(c, sessionId, dir, files) {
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
    await hovering
  }
  await c.tool("input.py", "move", ...c.compositor.focus)
  await sleep(800)
}

/** reuse.png: a right click on square 5 (green): its menu with "Mark ▸", "Remove mark" and "Use again". */
async function reuse(c, sessionId, dir, files) {
  const s = await bring(c, 5)
  const five = s.squares.find((each) => each.number === 5)
  const [x, y, w, h] = five.rect
  await c.tool("input.py", "rclick", Math.round(x + w / 2), Math.round(y + h / 2 + 32))
  try {
    const menu = await until(async () => readMenu(await c.app.ins.elements()), 5000)
    if (!menu) throw new Error("square 5's menu did not open")
    const keys = menu.rows.map((row) => row.key)
    for (const key of ["popup-item-mark", "popup-item-unmark", "popup-item-reuse"])
      if (!keys.includes(key)) throw new Error(`square 5's menu has no ${key}: ${menu.rows.map((row) => `${row.key} "${row.label}"`).join(", ")}`)
    await sleep(600) // the menu fades in
    const { all, path } = await capture(c, "reuse")
    const now = readMenu(all) ?? menu
    const shadow = [now.rect[0] - 6, now.rect[1] - 4, now.rect[2] + 12, now.rect[3] + 12]
    files["reuse.png"] = await framed(c, path, all, sessionId, [shadow, stripRect(await strip(c))], "center", join(dir, "reuse.png"))
    files["reuse.png"].rows = now.rows.map((row) => row.label)
  } finally {
    await c.app.ins.key("Escape")
    await sleep(600)
  }
}

/** marks.png: ★ on, so the strip shows only the marked messages; then ★ off again. */
async function marks(c, sessionId, dir, files) {
  await c.app.ins.action("star:on", "click")
  try {
    const s = await until(async () => {
      const now = await strip(c)
      return now.squares.length && now.squares.every(marked) && !now.entries.some((each) => each.kind === "gap") ? now : null
    }, 5000)
    if (!s) throw new Error(`★ did not leave only the marked squares: ${describe(await strip(c))}`)
    await sleep(800)
    const { all, path } = await capture(c, "marks")
    files["marks.png"] = await framed(c, path, all, sessionId, [stripRect(await strip(c))], "center", join(dir, "marks.png"))
    files["marks.png"].strip = describe(s)
  } finally {
    await c.app.ins.action("star:on", "click").catch(() => {})
    await sleep(800)
  }
}

/** time.png: the conversation at its end: the last question, its reply and the "↑ #10 · time" under it. */
async function time(c, sessionId, dir, files) {
  await toTheEnd(c, sessionId)
  await sleep(1200)
  const { all, path } = await capture(c, "time")
  const last = await turn(c, all, sessionId, 10)
  if (!last.bubble || !last.answer.length || !last.footer) throw new Error(`the last question is not whole on screen: bubble ${last.bubble?.rect}, reply ${last.answer.map((each) => each.rect)}, footer ${last.footer?.text}`)
  files["time.png"] = await framed(c, path, all, sessionId, [last.bubble.rect, ...last.answer.map((each) => each.rect), last.footer.rect], "bottom", join(dir, "time.png"))
  files["time.png"].footer = last.footer.text
}

/**
 * days.png: the two-day session in its time zone, the pointer on the day line until its help shows.
 * That help is the app's own tooltip, which its element tree does not list: its box is what
 * changed, next to the day line, between a shot before the hover and one during it.
 */
async function days(c, language, sessions, dir, files) {
  const sid = sessions.days.id
  await c.app.launch({ LANG: LANGUAGES[language], TZ: midnightAt(sessions.days.split) })
  await open(c, sid)
  await settled(c, sid)
  await sleep(1500)
  const s = await strip(c)
  const day = s.entries.find((entry) => entry.kind === "day")
  if (!day || !s.entries.some((entry) => entry.kind === "compaction")) throw new Error(`no day line or no compaction line: ${describe(s)}`)
  const before = await shot(c, "days-before")
  const [x, y, , h] = day.rect
  // Where the help can be: left of the day line (which may change on hover too), a few lines high.
  const around = [x - 400, y - 40, 400, h + 80]
  const hovering = hover(c, day.rect, 7)
  try {
    let tip
    let taken
    for (const wait of [2500, 1500, 1500]) {
      await sleep(wait)
      taken = await capture(c, "days")
      const found = await changes(c, before, taken.path, around)
      if (found && found[2] > 10 && found[3] > 10) {
        tip = found
        break
      }
    }
    if (!tip) throw new Error(`the day line's help "${day.help}" did not show left of the day line`)
    files["days.png"] = await framed(c, taken.path, taken.all, sid, [tip, stripRect(s)], "center", join(dir, "days.png"))
    files["days.png"].strip = describe(s)
    files["days.png"].help = day.help
    files["days.png"].tip = tip.map(Math.round)
  } finally {
    await hovering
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
 * the heroes in a wide window and the feature pictures in a narrow one (two compositors, one
 * after the other, both at scale 2); then, with `labels`, the app's words in every language. Each
 * language gets its own profile, so the app shows no tab of another language.
 */
async function run(language, opts, report, labels) {
  const dir = join(opts.out, language)
  mkdirSync(dir, { recursive: true })
  const files = (report.files[language] = {})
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
            // The narrow window: a second compositor (the app keeps the dark scheme and the marks).
            await c.app.stop()
            await compositor.stop()
            use(await startCompositor(profile, NARROW))
            c.app = createApp(profile, compositor, helper, { plugins, tz })
            await c.app.launch({ LANG: LANGUAGES[language] })
            await jump(c, sessions.demo.id, dir, files)
            // The other scenes read the conversation at its end, where the app shows no "↓" button.
            await toTheEnd(c, sessions.demo.id)
            await preview(c, sessions.demo.id, dir, files)
            await reuse(c, sessions.demo.id, dir, files)
            await marks(c, sessions.demo.id, dir, files)
            await time(c, sessions.demo.id, dir, files)
            await days(c, language, sessions, dir, files)
          } catch (error) {
            // What the window showed when it went wrong, next to where the pictures would have gone.
            await shot(c, "failed").then((path) => copyFileSync(path, join(opts.out, `${language}-failed.png`))).catch(() => {})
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
    }
  }
  // The guides' limits: a picture over them is written, and reported.
  const over = []
  for (const [language, files] of Object.entries(report.files))
    for (const [name, file] of Object.entries(files)) if (file.bytes > (name.startsWith("hero-") ? LIMIT.hero : LIMIT.crop)) over.push(`${language}/${name} ${file.kb} KB`)
  console.log(`\n${"picture".padEnd(22)} ${"size".padEnd(10)} KB`)
  for (const [language, files] of Object.entries(report.files))
    for (const [name, file] of Object.entries(files)) console.log(`${`${language}/${name}`.padEnd(22)} ${file.size.padEnd(10)} ${file.kb}`)
  if (over.length) console.error(`over the limit (crop ${LIMIT.crop / 1024} KB, hero ${LIMIT.hero / 1024} KB): ${over.join(", ")}`)
  if (failed.length) console.error(`failed: ${failed.join(", ")}`)
  if (failed.length || over.length) process.exitCode = 1
}

try {
  await main()
} catch (error) {
  console.error(`ERROR ${error.message}`)
  process.exitCode = 1
}
