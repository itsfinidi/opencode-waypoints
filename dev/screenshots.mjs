// Takes the pictures of the guides in the real OpenCode Desktop 2.6, headless, in a disposable
// profile (dev/real/): the made-up session of dev/demo.mjs, once in English and once in Spanish,
// in the dark theme, with a gap, two marks, a jump (so ↩ shows) and the "↑ #n" under a reply.
// With --labels it also reads, in each of the app's nine languages, the words of the app that the
// guides quote (the Settings button and the tabs of Settings) and prints them as JSON.
//
// Usage: node dev/screenshots.mjs [--out DIR] [--labels] [--keep]
//   --out DIR   Where en.png and es.png go. Default: docs/screenshots.
//   --labels    Also read the app's labels in en, es, fr, de, it, pt_BR, zh_CN, ja and ko.
//   --keep      Stops everything but keeps the profile folders, and prints their paths.
//
// Each language gets its own profile, and each profile downloads the app's browser engine
// (about 600 MB) on its first launch.
//
// Only sample text reaches the pictures: the sessions are seeded from dev/demo.mjs and answered
// by the fake model provider. The profile is always closed and deleted, and the real OpenCode
// profile is compared before and after.
import { copyFileSync, mkdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { apiClient, createApp, numbering, pluginsFolder } from "./check.mjs"
import { helperChannel } from "./check/drive.mjs"
import { bring, colorScheme, markSquare, open, settled, shot, strip } from "./check/steps.mjs"
import { demo } from "./demo.mjs"
import { start as startMock } from "./mock-provider.mjs"
import { inProfile, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { CLI } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const until = async (probe, timeout = 10_000) => {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    last = await probe()
    if (last) return last
    await sleep(200)
  }
  return last
}

/** The app's language for each guide's picture, and for each dictionary when reading labels. */
const SHOTS = { en: "en_US.UTF-8", es: "es_ES.UTF-8" }
const LANGUAGES = { en: "en_US.UTF-8", es: "es_ES.UTF-8", fr: "fr_FR.UTF-8", de: "de_DE.UTF-8", it: "it_IT.UTF-8", br: "pt_BR.UTF-8", zh: "zh_CN.UTF-8", ja: "ja_JP.UTF-8", ko: "ko_KR.UTF-8" }

function parse(argv) {
  const opts = { out: join(repo, "docs/screenshots"), labels: false, keep: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") opts.out = resolve(argv[++i])
    else if (argv[i] === "--labels") opts.labels = true
    else if (argv[i] === "--keep") opts.keep = true
    else throw new Error(`Unknown option ${argv[i]}. See the top of dev/screenshots.mjs.`)
  }
  return opts
}

/** The made-up session in one language, with a compaction after the fifth question (as `node dev/seed.mjs demo`). */
async function seedDemo(api, profile, language) {
  const { title, turns } = demo[language]
  const session = await api.post("/api/session", { title, location: { directory: join(profile.root, "work", "sandbox") } })
  for (const [index, [question]] of turns.entries()) {
    await api.post(`/api/session/${session.id}/prompt`, { text: question })
    await api.post(`/api/experimental/session/${session.id}/wait`)
    if (index === 4) {
      await api.post(`/api/session/${session.id}/compact`, {})
      await api.post(`/api/experimental/session/${session.id}/wait`)
    }
  }
  return session.id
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

/** One picture: the demo session open, a mark the gap hides, two marks in view, a jump to the 4th question. */
async function picture(c, sessionId, out) {
  await open(c, sessionId)
  await settled(c, sessionId)
  let s = await strip(c)
  const numbers = s.squares.map((each) => each.number)
  // Two marks the reader can see, and one the gap hides (its dot shows on the "…").
  const hidden = s.entries.find((each) => each.kind === "gap")
  if (hidden) {
    await bring(c, hidden.from)
    await markSquare(c, hidden.from, "orange")
    await bring(c, numbers.at(-1))
  }
  s = await strip(c)
  const visible = s.squares.map((each) => each.number)
  const [first, second] = [visible.at(-4), visible.at(-2)]
  if (first !== undefined) await markSquare(c, first, "green")
  if (second !== undefined) await markSquare(c, second, "purple")
  // A jump to an older message: ↩ appears, and the replies show "↑ #4", "↑ #5"…
  s = await strip(c)
  const target = s.squares.find((each) => each.number === 4) ?? s.squares[1]
  await c.app.ins.action(target.key, "click")
  await settled(c, sessionId)
  await sleep(1500)
  const final = await strip(c)
  const path = await shot(c, `waypoints-${Date.now()}`)
  copyFileSync(path, out)
  return { before: numbers.join(" "), after: final.entries.map((each) => (each.kind === "square" ? `${each.number}${each.selected ? "*" : ""}` : each.kind === "gap" ? `[${each.from}–${each.to}]` : each.kind)).join(" "), back: final.back.on }
}

/**
 * One disposable profile: the demo session in `language`, the app in that language and the dark
 * theme, one picture; then, with `labels`, the app's words in every language. Each picture gets its
 * own profile, so the app shows no tab of the other language.
 */
async function run(language, opts, report, labels) {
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
        console.log(`seeding the sample session (${language})…`)
        const sessionId = await seedDemo(api, profile, language)
        c.app = createApp(profile, compositor, helper, { plugins: pluginsFolder(profile, helper, true) })
        try {
          // The colour scheme is the app's own setting, picked by its English name; it stays for the next launch.
          await c.app.launch()
          await colorScheme(c, "Dark")
          if (language !== "en") await c.app.launch({ LANG: SHOTS[language] })
          try {
            report.shots[language] = await picture(c, sessionId, join(opts.out, `${language}.png`))
          } catch (error) {
            // What the window showed when it went wrong, next to where the picture would have gone.
            await shot(c, "failed").then((path) => copyFileSync(path, join(opts.out, `${language}-failed.png`))).catch(() => {})
            console.error(`state: ${JSON.stringify(await c.helper.order("state").catch((caught) => caught.message))}`)
            throw error
          }
          console.log(`${language}.png: ${JSON.stringify(report.shots[language])}`)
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
  const report = { shots: {}, labels: {} }
  for (const language of Object.keys(SHOTS)) await run(language, opts, report, opts.labels && language === "en")
}

try {
  await main()
} catch (error) {
  console.error(`ERROR ${error.message}`)
  process.exitCode = 1
}
