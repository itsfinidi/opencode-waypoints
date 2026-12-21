// Takes the pictures of the guides in the real OpenCode Desktop 2.6, headless, one disposable
// profile (dev/real/) per language, with the app in that language. For each language it writes
// docs/screenshots/<lang>/:
//   hero-dark.png, hero-light.png  the whole window: the made-up session of dev/demo.mjs, a mark
//                                  the gap hides, two marks in view, a jump to the 4th question (↩)
//                                  and "↑ #n · time" under the replies, in the dark and light theme
//   jump.png     the strip with ↩ and the square being read
//   preview.png  the preview card of question 7 and the strip
//   marks.png    the strip with only the marked messages (★ on)
//   time.png     question 4, its reply and the "↑ #4 · time" under it
//   reuse.png    a marked square's menu: "Mark ▸", "Remove mark", "Use again"
//   days.png     the two-day session: the strip with its day and compaction lines and the day line's help
// Every crop comes from the rects of the app's own elements, never from fixed coordinates.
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
/** Room around a crop, in points, and the largest pictures the guides take. */
const PAD = 12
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

// ---- Rects.

/** The smallest rect [x, y, w, h] holding every rect given. */
function union(...rects) {
  const all = rects.filter((rect) => rect && rect[2] > 0 && rect[3] > 0)
  if (!all.length) throw new Error("nothing to crop")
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
 * A floating box the app drew for `anchor` (a tooltip or a card): the outermost box holding the
 * text node `match` finds that sits left of the anchor and is not as wide as the window.
 */
function floatingBox(all, anchor, match) {
  const texts = all.filter((each) => typeof each.text === "string" && match(each.text) && each.rect[0] + each.rect[2] <= anchor[0] + 1 && each.rect[2] > 0)
  for (const text of texts) {
    const boxes = all.filter((each) => (text.path === each.path || text.path.startsWith(`${each.path}/`)) && each.rect[2] > 0 && each.rect[2] < 600 && each.rect[0] + each.rect[2] <= anchor[0] + 1)
    if (boxes.length) return boxes.reduce((big, each) => (each.rect[2] * each.rect[3] > big.rect[2] * big.rect[3] ? each : big)).rect
  }
  return undefined
}

/** Runs dev/crop.py: the rect of `from`, grown by `pad`, saved optimized as `to`. */
async function crop(from, to, rect, pad = PAD) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), from, to, ...rect.map((v) => String(Math.round(v))), "--pad", String(pad)])
  const [size, bytes, ...kind] = stdout.trim().split(" ")
  return { size, kb: Math.round(Number(bytes) / 102.4) / 10, bytes: Number(bytes), kind: kind.join(" ") }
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

/** The demo session open with the jump to 4: ↩ shows, and the window is the one of the heroes. */
async function stage(c, sessionId) {
  await open(c, sessionId)
  await settled(c, sessionId)
  const s = await jumpTo(c, sessionId, 4)
  if (!s.back.on) throw new Error(`no ↩ after the jump to 4: ${describe(s)}`)
  return s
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
  files["hero-light.png"] = await crop(path, join(dir, "hero-light.png"), [0, 0, 10_000, 10_000], 0)
  return describe(s)
}

async function heroDark(c, language, sessions, dir, files) {
  await c.app.launch({ LANG: "en_US.UTF-8" })
  await scheme(c, "Dark")
  await c.app.launch({ LANG: LANGUAGES[language] })
  const sid = sessions.demo.id
  const s = await stage(c, sid)
  const { all, path } = await capture(c, "hero-dark")
  files["hero-dark.png"] = await crop(path, join(dir, "hero-dark.png"), [0, 0, 10_000, 10_000], 0)
  // jump.png: the strip with ↩ and the square being read.
  if (!s.squares.some((each) => each.selected)) throw new Error(`no square selected after the jump: ${describe(s)}`)
  files["jump.png"] = await crop(path, join(dir, "jump.png"), stripRect(s))
  // time.png: question 4's bubble, its reply and the footer under the reply.
  const numbers = c.numbering(await c.api.messages(sid))
  const question = numbers.users[3]
  const replies = [...numbers.answerOf.entries()].filter(([, n]) => n === 4).map(([id]) => id)
  const message = all.find((each) => each.key === `u-${question}`)
  const bubble = message && (all.find((each) => each.path.startsWith(`${message.path}/`) && each.key === "bubble") ?? message)
  const answer = all.filter((each) => replies.some((id) => (each.key ?? "").startsWith(`t-${id}`)) && each.rect[2] > 0)
  const footer = readFooters(all).find((each) => each.sessionId === sid && each.number === 4)
  if (!bubble || !answer.length || !footer) throw new Error(`question 4 not whole on screen: bubble ${bubble?.rect}, reply ${answer.map((each) => each.rect)}, footer ${footer?.text}`)
  files["time.png"] = await crop(path, join(dir, "time.png"), union(bubble.rect, ...answer.map((each) => each.rect), footer.rect))
  files["time.png"].footer = footer.text
  return { strip: describe(s), footer: footer.text }
}

/** preview.png: the pointer over square 7 until its card shows; the window's own snap has no pointer. */
async function preview(c, dir, files) {
  const s = await strip(c)
  const seven = s.squares.find((each) => each.number === 7)
  if (!seven) throw new Error(`square 7 not shown: ${describe(s)}`)
  const [x, y, w, h] = seven.rect
  const hovering = c.tool("input.py", "hover", Math.round(x + w / 2), Math.round(y + h / 2 + 32), 6)
  try {
    const card = await until(async () => floatingBox(await c.app.ins.elements(), seven.rect, (text) => /· #7$/.test(text)), 4500, 150)
    if (!card) throw new Error("no preview card over square 7")
    await sleep(700) // the card fades in
    const { all, path } = await capture(c, "preview")
    const box = floatingBox(all, seven.rect, (text) => /· #7$/.test(text)) ?? card
    files["preview.png"] = await crop(path, join(dir, "preview.png"), union(box, stripRect(s)))
  } finally {
    await hovering
  }
  await c.tool("input.py", "move", 700, 300)
  await sleep(800)
}

/** reuse.png: a right click on square 5 (green): its menu with "Mark ▸", "Remove mark" and "Use again". */
async function reuse(c, dir, files) {
  const s = await strip(c)
  const five = s.squares.find((each) => each.number === 5)
  if (!five) throw new Error(`square 5 not shown: ${describe(s)}`)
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
    files["reuse.png"] = await crop(path, join(dir, "reuse.png"), union(now.rect, stripRect(await strip(c))))
    files["reuse.png"].rows = now.rows.map((row) => row.label)
  } finally {
    await c.app.ins.key("Escape")
    await sleep(600)
  }
}

/** marks.png: ★ on, so the strip shows only the marked messages; then ★ off again. */
async function marks(c, dir, files) {
  await c.app.ins.action("star:on", "click")
  try {
    const s = await until(async () => {
      const now = await strip(c)
      return now.squares.length && now.squares.every(marked) && !now.entries.some((each) => each.kind === "gap") ? now : null
    }, 5000)
    if (!s) throw new Error(`★ did not leave only the marked squares: ${describe(await strip(c))}`)
    await sleep(800)
    const { path } = await capture(c, "marks")
    files["marks.png"] = await crop(path, join(dir, "marks.png"), stripRect(await strip(c)))
    files["marks.png"].strip = describe(s)
  } finally {
    await c.app.ins.action("star:on", "click").catch(() => {})
    await sleep(800)
  }
}

/**
 * days.png: the two-day session in its time zone, the pointer on the day line until its help shows.
 * That help is the app's own tooltip, which its element tree does not list: its box is what
 * changed, next to the day line, between a shot before the hover and one during it.
 */
async function days(c, language, sessions, dir, files) {
  await c.app.launch({ LANG: LANGUAGES[language], TZ: midnightAt(sessions.days.split) })
  await open(c, sessions.days.id)
  await settled(c, sessions.days.id)
  await sleep(1500)
  const s = await strip(c)
  const day = s.entries.find((entry) => entry.kind === "day")
  if (!day || !s.entries.some((entry) => entry.kind === "compaction")) throw new Error(`no day line or no compaction line: ${describe(s)}`)
  const before = await shot(c, "days-before")
  const [x, y, w, h] = day.rect
  // Where the help can be: left of the day line (which may change on hover too), a few lines high.
  const around = [x - 400, y - 40, 400, h + 80]
  const hovering = c.tool("input.py", "hover", Math.round(x + w / 2), Math.round(y + h / 2 + 32), 7)
  try {
    let tip
    let path
    for (const wait of [2500, 1500, 1500]) {
      await sleep(wait)
      path = await shot(c, "days")
      const found = await changes(before, path, around)
      if (found && found[2] > 10 && found[3] > 10) {
        tip = found
        break
      }
    }
    if (!tip) throw new Error(`the day line's help "${day.help}" did not show left of the day line`)
    files["days.png"] = await crop(path, join(dir, "days.png"), union(tip, stripRect(s)))
    files["days.png"].strip = describe(s)
    files["days.png"].help = day.help
    files["days.png"].tip = tip.map(Math.round)
  } finally {
    await hovering
  }
}

/** The box of what changed between two shots inside `rect`, with dev/crop.py --changed; undefined when nothing did. */
async function changes(before, after, rect) {
  const { stdout } = await promisify(execFile)("python3", ["-I", join(repo, "dev/crop.py"), "--changed", before, after, ...rect.map((v) => String(Math.round(v)))])
  const text = stdout.trim()
  return text === "none" ? undefined : text.split(" ").map(Number)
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
 * the eight pictures; then, with `labels`, the app's words in every language. Each language gets
 * its own profile, so the app shows no tab of another language.
 */
async function run(language, opts, report, labels) {
  const dir = join(opts.out, language)
  mkdirSync(dir, { recursive: true })
  const files = (report.files[language] = {})
  await inProfile(
    async (profile) => {
      const mock = await startMock(profile.ports.mock)
      try {
        const compositor = await startCompositor(profile)
        await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
        const api = apiClient(profile)
        const helper = helperChannel(profile.root)
        const shots = join(profile.root, "shots")
        mkdirSync(shots, { recursive: true })
        const c = { profile, compositor, api, helper, shots, numbering, tool: (...args) => tool(profile, compositor, ...args) }
        console.log(`${language}: seeding the sample sessions…`)
        const [demoSession, daysSession] = await Promise.all([seedDemo(api, profile, language), seedDays(api, profile, language)])
        const sessions = { demo: demoSession, days: daysSession }
        // The app's clock: the sample session starts at 10:42 local time.
        c.app = createApp(profile, compositor, helper, { plugins: pluginsFolder(profile, helper, true), tz: clockAt(demoSession.started, CLOCK) })
        try {
          try {
            const light = await heroLight(c, language, sessions, dir, files)
            const dark = await heroDark(c, language, sessions, dir, files)
            console.log(`${language}: strip light ${light}; dark ${dark.strip}; footer ${JSON.stringify(dark.footer)}`)
            await preview(c, dir, files)
            await reuse(c, dir, files)
            await marks(c, dir, files)
            await days(c, language, sessions, dir, files)
          } catch (error) {
            // What the window showed when it went wrong, next to where the pictures would have gone.
            await shot(c, "failed").then((path) => copyFileSync(path, join(opts.out, `${language}-failed.png`))).catch(() => {})
            console.error(`state: ${JSON.stringify(await c.helper.order("state").catch((caught) => caught.message))}`)
            throw error
          }
          for (const [name, file] of Object.entries(files)) console.log(`${language}/${name}: ${JSON.stringify(file)}`)
          if (labels)
            for (const [code, lang] of Object.entries(LANGUAGES)) {
              await c.app.launch({ LANG: lang })
              report.labels[code] = await readLabels(c)
              console.log(`labels ${code} (LANG=${lang}): ${JSON.stringify(report.labels[code])}`)
            }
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
