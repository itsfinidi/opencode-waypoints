// Takes the terminal picture of the guides in OpenCode's real terminal (2.6.6 or later), headless,
// one disposable profile (dev/real/) per language: docs/screenshots/<lang>/terminal.png, the whole
// terminal at 160×45 with Waypoints' grid in its sidebar. The made-up session of dev/demo.mjs in
// that language, with Waypoints' texts in it (LANG): questions 1–3 a day before the rest (each day's
// name over its numbers), a compaction after 5 (a `│`), 5 marked green and 7 purple, and the end of
// the conversation, as the session opens. The terminal's own words stay in English: it has no other
// language. The guide in European Portuguese shows the Brazilian picture, as its labels.
//
// Usage: node dev/tui/demo.mjs [--only LANG[,LANG...]] [--out DIR] [--keep]
//   --only   Only these languages (en es fr de it br zh ja ko). Default: all nine, one after another.
//   --out    Where the <lang>/ folders go. Default: docs/screenshots.
//   --keep   Stops everything but keeps the profile folders, and prints their paths.
//
// It runs the terminal as dev/check-tui.mjs does (dev/tui/driver.py, pyte, Pillow), with this
// checkout's built files in the profile's cli.json. The first two days are made as that check's
// "yesterday" session: seeded at once, then exported, moved one day back, deleted and imported again
// with the same ids, through the profile's own command line interface. Only sample text reaches
// the pictures. Each profile is closed and deleted, and the real OpenCode profile is compared
// before and after. Every picture is checked before it is kept: the header, both days, the compaction and both
// marks must be on screen and the last question at the top of the conversation's end, or the run
// exits with 1.
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { apiClient } from "../check.mjs"
import { configure, packageFolder, python, sourceTexts, startDriver, terminal } from "../check-tui.mjs"
import { demo } from "../demo.mjs"
import { start as startMock } from "../mock-provider.mjs"
import { inProfile } from "../real/app.mjs"
import { CLI } from "../real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..")
const LANGUAGES = { en: "en_US.UTF-8", es: "es_ES.UTF-8", fr: "fr_FR.UTF-8", de: "de_DE.UTF-8", it: "it_IT.UTF-8", br: "pt_BR.UTF-8", zh: "zh_CN.UTF-8", ja: "ja_JP.UTF-8", ko: "ko_KR.UTF-8" }
/** The glyph forms of each language's wide characters (dev/tui/shot.py). */
const CJK = { zh: "SC", ja: "JP", ko: "KR" }
/** The marks, as the Desktop pictures have them: their place among the five colours of the dialog. */
const MARKS = [
  { number: 5, color: "green", index: 2 },
  { number: 7, color: "purple", index: 4 },
]
const DAY = 86_400_000

function parse(argv) {
  const opts = { only: Object.keys(LANGUAGES), out: join(repo, "docs/screenshots"), keep: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--only") opts.only = (argv[++i] ?? "").split(",").filter(Boolean)
    else if (argv[i] === "--out") opts.out = resolve(argv[++i])
    else if (argv[i] === "--keep") opts.keep = true
    else throw new Error(`Unknown option ${argv[i]}. See the top of dev/tui/demo.mjs.`)
  }
  const unknown = opts.only.filter((language) => !LANGUAGES[language])
  if (unknown.length || !opts.only.length) throw new Error(`--only takes some of ${Object.keys(LANGUAGES).join(",")}`)
  return opts
}

/** The demo session in `language`: questions 1–3 one day back, a compaction after 5. */
async function seedDemo(api, profile, language) {
  const { title, turns } = demo[language]
  const sandbox = join(profile.root, "work", "sandbox")
  const { id } = await api.post("/api/session", { title, location: { directory: sandbox } })
  for (const [index, [question]] of turns.entries()) {
    await api.post(`/api/session/${id}/prompt`, { text: question })
    await api.post(`/api/experimental/session/${id}/wait`)
    if (index === 4) {
      await api.post(`/api/session/${id}/compact`, {})
      await api.post(`/api/experimental/session/${id}/wait`)
    }
  }
  const { stdout } = await profile.exec(CLI, ["session", "export", id], { timeout: 120_000 })
  const data = JSON.parse(stdout)
  const cut = data.messages.findIndex((message) => message.type === "user" && message.text === turns[3][0])
  if (cut < 0) throw new Error(`${language}: question 4 is not in the export`)
  for (const message of data.messages.slice(0, cut)) for (const key of Object.keys(message.time ?? {})) if (typeof message.time[key] === "number") message.time[key] -= DAY
  data.info.time.created -= DAY
  const file = join(profile.root, "demo.json")
  writeFileSync(file, JSON.stringify(data))
  await api.del(`/api/session/${id}`)
  await profile.exec(CLI, ["session", "import", "--directory", sandbox, file], { timeout: 120_000 })
  return id
}

/** Marks `number` from its dialog (/wp-mark), choosing the colour by its place: no typing in the language. */
async function mark(c, texts, { number, index }) {
  await c.term.slash(`/wp-mark ${number}`)
  const title = texts["tui.mark.title"].replace("{{number}}", String(number))
  if ((await c.term.wait(title, 5000)) === null) throw new Error(`the dialog "${title}" did not open`)
  await c.term.settle()
  for (let i = 0; i < index; i++) await c.term.write("\x1b[B")
  await c.term.settle()
  // Enter only while the dialog is open and the box where you type is empty: it can send nothing.
  await c.term.enterWhen((screen) => screen.dialogOpen(title), `the dialog "${title}" open, with nothing in the box where you type`)
  await c.term.settle()
}

const hex = (color) => String(color ?? "").replace(/^#/, "").toLowerCase()

async function take(language, opts, bin, all) {
  const env = LANGUAGES[language]
  await inProfile(
    async (profile) => {
      console.log(`${language}: profile ${profile.root}`)
      const mock = await startMock(profile.ports.mock)
      const shots = join(repo, "notas.local/evidencia/2026-12-21-terminal/task8/pictures")
      mkdirSync(shots, { recursive: true })
      const c = { profile, shots, prefix: `${language}-`, ...all }
      try {
        await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
        const api = apiClient(profile)
        c.sessions = { demo: await seedDemo(api, profile, language) }
        c.pkg = packageFolder(c)
        await configure(c, "cli.json")
        // The driver's own environment picks the glyph forms of the picture.
        c.driver = startDriver({ root: profile.root, env: { ...profile.env, WAYPOINTS_SHOT_CJK: CJK[language] ?? "SC" } }, bin)
        c.term = terminal(c)
        try {
          const texts = { ...all.texts.en, ...all.texts[language] }
          await c.term.open("demo", { env: { LANG: env } })
          for (const each of MARKS) await mark(c, texts, each)
          const last = demo[language].turns[9][0]
          await c.term.settle(0.6, 10)
          const screen = await c.term.screen()
          await c.term.dump("terminal", `${language}: the terminal picture`)
          const grid = screen.grid()
          const problems = []
          if (!screen.lines.some((line) => line.includes(`┃  ${last.slice(0, 12)}`))) problems.push("the last question is not on screen")
          if (grid?.header.text !== "Waypoints · 10") problems.push(`header "${grid?.header.text}"`)
          const kinds = grid?.lines.map((line) => line.kind).join(",")
          if (kinds !== "text,cells,text,cells") problems.push(`lines ${kinds}`)
          if (!screen.cell(5)?.compaction) problems.push("no compaction after 5")
          // A line wider than the sidebar is cut by the terminal itself, with "..." in its middle.
          for (const line of grid?.lines ?? []) if (line.kind !== "cells" && line.text.includes("...")) problems.push(`the terminal cut the line "${line.text}"`)
          for (const { number, color } of MARKS) if (hex(screen.cell(number)?.bg) !== hex(all.markHex[color])) problems.push(`square ${number} is ${screen.cell(number)?.bg}, not ${color}`)
          if (problems.length) throw new Error(`${language}: ${problems.join("; ")}`)
          const out = join(opts.out, language, "terminal.png")
          mkdirSync(dirname(out), { recursive: true })
          await c.driver.call("shot", { path: out })
          console.log(`${language}: ${out} — ${grid.lines.filter((line) => line.kind !== "cells").map((line) => line.text).join(" | ")}`)
        } finally {
          await c.term.stop()
          await c.driver.close()
        }
      } finally {
        await new Promise((done) => mock.close(done))
      }
    },
    { keep: opts.keep },
  )
}

const opts = parse(process.argv.slice(2))
const bin = await python()
const all = sourceTexts(Object.keys(LANGUAGES))
let failed = false
for (const language of opts.only) {
  try {
    await take(language, opts, bin, all)
  } catch (error) {
    failed = true
    console.error(`ERROR ${language}: ${error.message}`)
    if (/real profile|Profile still there/.test(error.message)) break
  }
}
process.exitCode = failed ? 1 : 0
