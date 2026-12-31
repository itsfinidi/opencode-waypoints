// Checks Waypoints inside OpenCode's real terminal (2.6.6 or later), headless, in a disposable
// profile (dev/real/profile.mjs). Seeds sessions through the profile's own background service,
// runs the terminal in a pseudo-terminal attached to that service (dev/tui/driver.py, pyte),
// drives it with keys and mouse clicks, reads its screen, and prints one line per step:
// `PASS|FAIL|SKIP <id> <detail>`, then the totals. The profile is always closed and deleted, and
// the real OpenCode profile is compared before and after.
//
// Usage: node dev/check-tui.mjs [--via folder|npm|copy] [--only ID,ID...] [--keep] [--shots DIR]
//   --via folder  Waypoints from this checkout's built files (package.json's exports, tui/ and
//                 gui/), copied into the profile and named in its cli.json (default).
//   --via npm     Waypoints packed (with an npm cache of its own) and installed from a throwaway
//                 local registry with `opencode plugin add`, which must download the archive from
//                 it; then the grid and clicks on the installed copy (N1).
//   --via copy    Waypoints as a local copy the guides tell people to name: this commit's files
//                 (`git archive HEAD`, as in a ZIP or a clone), full package.json and tsconfig.json
//                 included; first as they are, then with `npm ci --ignore-scripts` run inside (a
//                 contributor's clone, with its own solid-js and @opentui). Each copy is named in
//                 cli.json, then in opencode.json, and checked with T1 and T2; then T12.
//   --only        Runs only these steps (setup still runs; a step that needs an earlier one may fail).
//   --keep        Stops everything but keeps the profile folder, and prints its path.
//   --shots DIR   Where the screens go (text and PNG). Default:
//                 notas.local/evidencia/2026-12-21-terminal/check/ when that folder exists, else
//                 the profile (deleted with it).
//
// The terminal is ~/.opencode/bin/opencode, or WAYPOINTS_OPENCODE_TUI, at 160×45 unless a step
// says otherwise. pyte and Pillow come from a venv this script makes under
// /tmp/opencode/waypoints-tui-venv when it is missing. Before a screen is read it has to settle:
// no change for 300 ms, at most 10 s.
//
// Exit code 1 on any FAIL, on any SKIP (unless --only), on a setup error, or when the real
// profile changed.
import { execFile, spawn } from "node:child_process"
import { cpSync, existsSync, mkdirSync, openSync, closeSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { fileURLToPath, pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { apiClient } from "./check.mjs"
import { seed } from "./check/seed.mjs"
import { demo } from "./demo.mjs"
import { serve as serveRegistry } from "./local-registry.mjs"
import { start as startMock } from "./mock-provider.mjs"
import { inProfile } from "./real/app.mjs"
import { CLI, realHome, writeConfig } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const run = promisify(execFile)
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const TUI = process.env.WAYPOINTS_OPENCODE_TUI ?? join(realHome(), ".opencode/bin/opencode")
const VENV = "/tmp/opencode/waypoints-tui-venv"
// At this size the 230 session shows 1 and 35–230: the steps that click in it choose among those.
const SIZE = { cols: 160, rows: 45 }

function parse(argv) {
  const opts = { via: "folder", keep: false, only: null, shots: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--via") opts.via = argv[++i]
    else if (arg === "--keep") opts.keep = true
    else if (arg === "--only") opts.only = new Set(argv[++i].split(","))
    else if (arg === "--shots") opts.shots = resolve(argv[++i])
    else throw new Error(`Unknown option ${arg}. See the top of dev/check-tui.mjs.`)
  }
  if (!["folder", "npm", "copy"].includes(opts.via)) throw new Error("--via takes folder, npm or copy")
  return opts
}

// ---- Python with pyte and Pillow.

async function python() {
  const bin = join(VENV, "bin/python")
  if (!existsSync(bin)) {
    console.log(`making ${VENV}`)
    // System packages stay visible (Pillow is often there already). Without pip: not every
    // Python ships ensurepip; pip or uv installs into it below.
    await run("python3", ["-m", "venv", "--without-pip", "--system-site-packages", VENV], { timeout: 120_000 })
  }
  const missing = []
  for (const [module, pkg] of [["pyte", "pyte"], ["PIL", "pillow"]]) {
    try {
      await run(bin, ["-I", "-c", `import ${module}`])
    } catch {
      missing.push(pkg)
    }
  }
  if (missing.length) {
    console.log(`installing ${missing.join(", ")} into ${VENV}`)
    const uv = [process.env.WAYPOINTS_UV, join(realHome(), ".local/bin/uv"), "/usr/bin/uv", "/usr/local/bin/uv"].find((path) => path && existsSync(path))
    try {
      if (uv) await run(uv, ["pip", "install", "--quiet", "--no-cache", "--python", bin, ...missing], { timeout: 300_000 })
      else await run(bin, ["-m", "pip", "install", "--quiet", "--no-cache-dir", "--disable-pip-version-check", ...missing], { timeout: 300_000 })
    } catch (error) {
      throw new Error(`Could not install ${missing.join(", ")} into ${VENV} (${error.message.split("\n")[0]}). Install them there with pip or uv and run again.`)
    }
  }
  return bin
}

// ---- The driver: one Python process per run, one terminal at a time.

function startDriver(profile, bin) {
  const log = join(profile.root, "logs", "driver.log")
  const err = openSync(log, "a")
  const child = spawn(bin, ["-I", join(repo, "dev/tui/driver.py")], { env: profile.env, cwd: profile.root, stdio: ["pipe", "pipe", err], detached: true })
  closeSync(err)
  const waiting = new Map()
  let next = 1
  let gone = null
  createInterface({ input: child.stdout }).on("line", (line) => {
    if (!line.trim()) return
    const reply = JSON.parse(line)
    const done = waiting.get(reply.id)
    if (done) {
      waiting.delete(reply.id)
      done(reply)
    }
  })
  child.once("exit", (code) => {
    gone = new Error(`the driver exited (${code}); see ${log}`)
    for (const done of waiting.values()) done({ ok: false, error: gone.message })
    waiting.clear()
  })
  async function call(cmd, args = {}, timeout = 120_000) {
    if (gone) throw gone
    const id = next++
    const reply = await new Promise((done) => {
      const timer = setTimeout(() => {
        waiting.delete(id)
        done({ ok: false, error: `driver ${cmd}: no answer in ${timeout / 1000} s` })
      }, timeout)
      waiting.set(id, (message) => {
        clearTimeout(timer)
        done(message)
      })
      child.stdin.write(JSON.stringify({ id, cmd, ...args }) + "\n")
    })
    if (!reply.ok) throw new Error(reply.error)
    return reply
  }
  async function close() {
    if (!gone) {
      child.stdin.end()
      for (let i = 0; i < 100 && !gone; i++) await sleep(100)
    }
    if (!gone)
      try {
        process.kill(-child.pid, "SIGKILL")
      } catch {}
  }
  return { call, close, log }
}

// ---- What is on screen.

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** A settled screen: its lines, the colour of each cell, and Waypoints' grid in the sidebar. */
class Screen {
  constructor(reply) {
    this.lines = reply.lines
    // Per line, the places in its text of characters two cells wide (Chinese, Japanese, Korean):
    // the text has one character for their two cells, so columns and places differ after them.
    this.wide = reply.wide ?? []
    this.fg = reply.fg ?? null
    this.bg = reply.bg ?? null
    this.cols = reply.cols
    this.rows = reply.rows
    this.text = reply.lines.map((line) => line.trimEnd()).join("\n")
  }
  /** The 0-based column of place `index` in line `y` (0-based). */
  column(y, index) {
    return index + (this.wide[y] ?? []).filter((place) => place < index).length
  }
  /** The place in line `y`'s text of the character at 0-based column `col` (or the wide one it is in). */
  place(y, col) {
    let index = col
    for (const place of this.wide[y] ?? []) if (this.column(y, place) < col) index--
    return Math.max(0, index)
  }
  /** The first place `pattern` matches: 1-based x (a column) and y. */
  find(pattern, { from = 0, minX = 1, maxX = Infinity } = {}) {
    const re = typeof pattern === "string" ? new RegExp(escape(pattern)) : pattern
    for (let y = from; y < this.lines.length; y++) {
      const line = this.lines[y]
      const flags = re.flags.includes("g") ? re.flags : re.flags + "g"
      const all = new RegExp(re.source, flags)
      for (let match = all.exec(line); match; match = all.exec(line)) {
        const x = this.column(y, match.index) + 1
        if (x >= minX && x <= maxX) return { x, y: y + 1, text: match[0] }
        if (match[0] === "") all.lastIndex++
      }
    }
    return null
  }
  has(pattern) {
    return this.find(pattern) !== null
  }
  /** Waypoints' header in the sidebar, `Waypoints · 230` or `Waypoints · …`. */
  header() {
    return this.find(/Waypoints · (\d+|…)/)
  }
  /**
   * The grid under the header: each line is cells or a text (the name of a day, or what a compaction
   * or an arrow says under the mouse), up to an empty one. Cells carry their label, number (none for a gap or a
   * pending prompt), place, colours and whether a compaction (`│`) comes after them.
   */
  grid() {
    const head = this.header()
    if (!head) return null
    const lines = []
    for (let y = head.y; y < this.lines.length; y++) {
      const start = this.place(y, head.x - 1)
      const rest = this.lines[y].slice(start).trimEnd()
      if (rest === "") break
      if (!/^(?:\s+(?:\d+|‹|›|·)\s*│?)+$/.test(rest)) {
        lines.push({ kind: "text", y: y + 1, text: rest })
        continue
      }
      const cells = [...rest.matchAll(/(\d+|‹|›|·)(\s*│)?/g)].map((match) => {
        const x = this.column(y, start + match.index) + 1
        const label = match[1]
        return { label, kind: /[‹›]/.test(label) ? "gap" : undefined, number: /^\d+$/.test(label) ? Number(label) : undefined, x, y: y + 1, width: label.length, compaction: match[2] === undefined ? undefined : x + match[2].length + label.length - 1, fg: this.fg?.[y]?.[x - 1] ?? null, bg: this.bg?.[y]?.[x - 1] ?? null }
      })
      lines.push({ kind: "cells", y: y + 1, cells })
    }
    return { header: head, lines, cells: lines.flatMap((line) => line.cells ?? []) }
  }
  cell(number) {
    return this.grid()?.cells.find((cell) => cell.number === number) ?? null
  }
  /**
   * The one line of text in the box where you type, or null when the box is not where 2.6.6 draws
   * it: three rows above its bottom edge (╹▀▀…), under a padding row and over the agent's row.
   */
  promptText() {
    const y = this.lines.findIndex((line) => /^\s*╹▀/.test(line))
    if (y < 3) return null
    const match = this.lines[y - 3].match(/^\s*┃(?: {1,3}(.*?))?(?:\s{3,}|\s*$)/)
    return match ? (match[1] ?? "").trim() : null
  }
  /** The palette is open and its search holds exactly `query` (2.6.6: the search row ends in "esc"). */
  paletteHolds(query) {
    const re = new RegExp(`\\s{3}${escape(query)}\\s{2,}esc(?:\\s|$)`)
    return this.lines.some((line) => re.test(line))
  }
  /** The palette is open, with nothing typed in it. */
  paletteOpen() {
    return this.paletteHolds("Search commands")
  }
  /** Whether `text` stands alone in the middle of a line, where 2.6.6 centres its dialogs. */
  inMiddle(text) {
    const re = new RegExp(`(?:^|\\s{3})${escape(text)}(?:\\s{2}|\\s*$)`)
    return this.lines.some((line, y) => {
      const match = re.exec(line)
      if (match === null) return false
      const x = this.column(y, match.index + match[0].indexOf(text))
      return x >= Math.floor(this.cols * 0.12) && x < Math.floor(this.cols * 0.75)
    })
  }
  /**
   * A dialog's input holds exactly `text`: it stands alone in the middle of the screen, and the box
   * where you type is recognised and does not hold it. A box that can't be recognised fails safe.
   */
  dialogHolds(text) {
    const prompt = this.promptText()
    return this.inMiddle(text) && prompt !== null && prompt !== text
  }
  /**
   * A dialog titled `title` is open and the box where you type is recognised and empty: an Enter
   * then goes to the dialog, and nothing could be sent (for a choice made with the arrow keys).
   */
  dialogOpen(title) {
    return this.inMiddle(title) && this.promptText() === ""
  }
}

// ---- The terminal in the profile.

function terminal(c) {
  const driver = c.driver
  let current = null
  const term = {
    get current() {
      return current
    },
    /** Starts the terminal in `session` (a key of c.sessions), stopping the one before. */
    async open(session, { cols = SIZE.cols, rows = SIZE.rows, env = {}, ready = /Waypoints · \d+/, fresh = false, settle = true } = {}) {
      const key = JSON.stringify({ session, cols, rows, env })
      if (!fresh && current?.key === key && (await driver.call("alive")).alive) return
      await term.stop()
      const sessionID = c.sessions[session]
      if (!sessionID) throw new Error(`no seeded session "${session}"`)
      await driver.call("start", { argv: [TUI, "-s", sessionID], cwd: join(c.profile.root, "work", "sandbox"), env: { ...c.profile.env, ...env }, cols, rows })
      current = { key, session, sessionID }
      if (ready) {
        const found = await term.wait(ready, 60_000)
        if (found === null) {
          await term.dump(`${session}-not-ready`, `${session}: ${ready} never showed`)
          throw new Error(`the terminal did not show ${ready} within 60 s`)
        }
      }
      // `settle: false` returns as soon as `ready` shows, for what must happen right at start (W2).
      if (settle) await term.settle()
    },
    async stop() {
      if (current === null) return
      current = null
      await driver.call("stop", {}, 30_000).catch(() => {})
    },
    settle: (quiet = 0.3, timeout = 10) => driver.call("settle", { quiet, timeout }, (timeout + 10) * 1000),
    /** Seconds until `pattern` (a Python regex over the screen's lines) matches, or null. */
    async wait(pattern, timeout = 10_000) {
      const source = pattern instanceof RegExp ? pattern.source : escape(pattern)
      const reply = await driver.call("wait", { pattern: source, timeout: timeout / 1000 }, timeout + 30_000)
      return reply.elapsed
    },
    /** The settled screen, with colours. */
    async screen({ settle = true } = {}) {
      if (settle) await term.settle()
      return new Screen(await driver.call("screen", { colors: true }))
    },
    write: (data) => driver.call("write", { data }),
    type: (text) => driver.call("type", { text }),
    click: (x, y, button = 0) => driver.call("click", { x, y, button }),
    move: (x, y) => driver.call("move", { x, y }),
    wheel: (x, y, direction, count = 1) => driver.call("wheel", { x, y, direction, count }),
    resize: (cols, rows) => driver.call("resize", { cols, rows }),
    key: {
      enter: () => driver.call("write", { data: "\r", pump: 0.1 }),
      esc: () => driver.call("write", { data: "\x1b", pump: 0.2 }),
    },
    /**
     * Types a slash command, lets the completion settle, then Enter, but only once the box where
     * you type holds exactly `text`: an Enter on anything else could send it as a message.
     */
    async slash(text) {
      await term.type(text)
      await term.settle(0.4, 3)
      await term.enterWhen((screen) => screen.promptText() === text, `the box where you type holds "${text}"`)
    },
    /**
     * Reads the screen until `holds(screen)`, reading the terminal's output in between, for at most
     * `timeout` ms; returns the last screen read. A quiet screen is not a sign the terminal has drawn
     * the last keys: in T9, right after ctrl+x b, it drew none of `/wp-mark 7` while it was typed, so
     * a wait for quiet ended at once with the box still empty.
     */
    async until(holds, timeout = 3000) {
      for (const end = Date.now() + timeout; ; ) {
        const screen = await term.screen({ settle: false })
        if (holds(screen) || Date.now() >= end) return screen
        await term.settle(0.05, 0.1)
      }
    },
    /**
     * Presses Enter only when `holds(screen)`, waited for with `until`; otherwise Escape and a
     * failure. Every Enter that runs a command typed by the check goes through here (N1 once sent
     * "Waypoints: diagnostics" as a message: the palette had closed under it).
     */
    async enterWhen(holds, what) {
      const screen = await term.until(holds)
      if (!holds(screen)) {
        await term.dump(`unsafe-enter-${Date.now()}`, `Enter not pressed: ${what} was not on screen`)
        await term.key.esc()
        throw new Failure(`Enter not pressed: ${what} was not on screen (prompt: ${JSON.stringify(screen.promptText())})`)
      }
      await term.key.enter()
    },
    /** Opens the palette (ctrl+p) and types `query`. */
    async palette(query) {
      await term.write("\x10")
      await term.settle(0.3, 3)
      await term.type(query)
      await term.settle(0.4, 3)
    },
    /** Waypoints: diagnostics, from the palette: the lines of its dialog, then the dialog closed. */
    async diagnose(dump) {
      const query = c.texts.en["command.diagnose"]
      await term.palette(query)
      if (dump) await term.dump(`${dump}-palette`, "the palette before Enter")
      await term.enterWhen((screen) => screen.paletteHolds(query), `the palette holding "${query}"`)
      const seen = await term.wait(/Problems: /, 10_000)
      const screen = await term.screen()
      const lines = []
      for (const line of screen.lines) {
        const match = line.match(/(?:Version|Parts added|Message list|Problems): .*?(?=\s{3,}|┃|$)/)
        if (match) lines.push(match[0].trim())
      }
      await term.key.esc()
      await term.settle()
      return { seen: seen !== null, lines, text: screen.text, problems: lines.find((line) => line.startsWith("Problems:"))?.slice("Problems:".length).trim() }
    },
    /** Writes the screen as text and PNG into the shots folder. */
    async dump(name, note = "") {
      const base = join(c.shots, `${c.prefix}${name}`)
      await driver.call("dump", { path: `${base}.txt`, note })
      await driver.call("shot", { path: `${base}.png` }).catch((error) => console.log(`shot ${name}: ${error.message}`))
      return base
    },
  }
  return term
}

// ---- Checks of the screen.

/**
 * The transcript's first rows (2–6) hold `┃  <text>`: where a jump puts its message. The same
 * pattern works in Python (the driver's wait, without re.M) and here: ^ is the top of the screen.
 */
const atTop = (text) => new RegExp(`^(?:[^\\n]*\\n){1,5}[^\\n]{0,8}┃ {1,3}${escape(text)}(?![0-9])`)
/** The transcript is at its end: no "Jump to latest" and the last reply's last line is there. */
const atEnd = (screen, lastLine) => !screen.has("Jump to latest") && screen.has(lastLine)

class Failure extends Error {}
const expect = (condition, message) => {
  if (!condition) throw new Failure(message)
}
const hex = (color) => String(color ?? "").replace(/^#/, "").toLowerCase()

/** Clicks square `number` and returns the seconds until `landed` shows (null when it never does). */
async function clickSquare(c, number, landed, { button = 0, timeout = 5000, settle = true } = {}) {
  const screen = await c.term.screen({ settle })
  const cell = screen.cell(number)
  expect(cell, `square ${number} is not on screen`)
  const started = Date.now()
  await c.term.click(cell.x + Math.floor(cell.width / 2), cell.y, button)
  if (!landed) return null
  const found = await c.term.wait(landed, timeout)
  return found === null ? null : (Date.now() - started) / 1000
}

async function slashJump(c, number, landed, timeout = 5000) {
  const text = `/wp ${number}`
  await c.term.type(text)
  await c.term.settle(0.4, 3)
  const started = Date.now()
  await c.term.enterWhen((screen) => screen.promptText() === text, `the box where you type holding "${text}"`)
  const found = await c.term.wait(landed, timeout)
  return found === null ? null : (Date.now() - started) / 1000
}

/** The mark dialog is open for `number`: choose `color` by typing its name, then Enter. */
async function chooseMark(c, number, color, dump) {
  const title = c.texts.en["tui.mark.title"].replace("{{number}}", String(number))
  const open = await c.term.wait(new RegExp(`${escape(title)}\\s`), 5000)
  expect(open !== null, `the mark dialog "${title}" did not open`)
  await c.term.settle()
  const name = c.texts.en[`mark.${color}`]
  await c.term.type(name)
  await c.term.settle()
  if (dump) await c.term.dump(dump, `the mark dialog for ${number} holding "${name}", before Enter`)
  await c.term.enterWhen((screen) => screen.dialogHolds(name), `the mark dialog holding "${name}"`)
  await c.term.settle()
}

/** New lines in the profile's OpenCode logs since `mark`, that look like errors. */
function logMark(c) {
  const dir = join(c.profile.root, ".local/share/opencode/log")
  const sizes = {}
  if (existsSync(dir)) for (const name of readdirSync(dir)) sizes[name] = statSync(join(dir, name)).size
  return { dir, sizes }
}
function logErrorsSince(mark) {
  const out = { lines: 0, errors: [] }
  if (!existsSync(mark.dir)) return out
  for (const name of readdirSync(mark.dir)) {
    const text = readFileSync(join(mark.dir, name), "utf8").slice(mark.sizes[name] ?? 0)
    for (const line of text.split("\n")) {
      if (!line.trim()) continue
      out.lines++
      // 2.6.6 logs `level=INFO|WARN|ERROR`.
      if (/\blevel=(ERROR|FATAL)\b|\bERROR\b/.test(line)) out.errors.push(`${name}: ${line.slice(0, 300)}`)
    }
  }
  return out
}

// ---- The steps.

const STEPS = [
  {
    id: "T1",
    title: "grid",
    run: async (c) => {
      await c.term.open("long")
      const screen = await c.term.screen()
      await c.term.dump("t1-grid", "T1: the 230 session at 160×45")
      const grid = screen.grid()
      expect(grid, "no Waypoints header on screen")
      expect(grid.header.text === "Waypoints · 230", `header is "${grid.header.text}"`)
      expect(screen.cell(1) && screen.cell(230), `squares on screen: ${grid.cells.map((cell) => cell.label).join(",").slice(0, 120)}`)
      const gaps = grid.cells.filter((cell) => cell.kind === "gap").length
      const pages = await turnPages(c, screen)
      const diag = await c.term.diagnose()
      expect(diag.problems === "None", `diagnostics: ${diag.lines.join(" | ")}`)
      // M28: a sidebar that overflows (a short screen), scrolled with the wheel: the grid must stay bounded.
      const m28 = await sidebarScroll(c)
      return { status: "PASS", detail: `"${grid.header.text}", ${grid.cells.length} squares (${gaps} gaps), 1 and 230 on screen, ${grid.lines.length} rows; diagnostics: ${diag.lines.find((line) => line.startsWith("Parts added")) ?? "?"}; pages: ${pages}; M28: ${m28}` }
    },
  },
  {
    id: "T2",
    title: "click",
    run: async (c) => {
      await c.term.open("long")
      const times = []
      for (const n of [50, 37, 180]) {
        const took = await clickSquare(c, n, atTop(`message ${n}`))
        await c.term.dump(`t2-click-${n}`, `T2: click on ${n}`)
        expect(took !== null, `a click on ${n} did not land on "message ${n}" at the top`)
        expect(took <= 2, `a click on ${n} took ${took.toFixed(2)} s`)
        times.push(`${n}: ${took.toFixed(2)} s`)
      }
      return { status: "PASS", detail: times.join(", ") }
    },
  },
  {
    id: "T3",
    title: "wp",
    run: async (c) => {
      const times = []
      await c.term.open("long")
      for (const n of [2, 115, 229]) {
        const took = await slashJump(c, n, atTop(`message ${n}`))
        await c.term.dump(`t3-long-wp-${n}`, `T3: /wp ${n} in the 230 session`)
        expect(took !== null, `/wp ${n} did not land on "message ${n}"`)
        times.push(`long ${n}: ${took.toFixed(2)} s`)
      }
      await c.term.open("thirty")
      for (const n of [1, 15, 30]) {
        const took = await slashJump(c, n, atTop(`thirty ${n}`))
        await c.term.dump(`t3-thirty-wp-${n}`, `T3: /wp ${n} in the 30 session`)
        expect(took !== null, `/wp ${n} did not land on "thirty ${n}"`)
        times.push(`thirty ${n}: ${took.toFixed(2)} s`)
      }
      return { status: "PASS", detail: times.join(", ") }
    },
  },
  {
    id: "T4",
    title: "attachments",
    run: async (c) => {
      await c.term.open("attachments")
      const screen = await c.term.screen()
      await c.term.dump("t4-grid", "T4: attachments, square 1 dim")
      const one = screen.cell(1)
      const two = screen.cell(2)
      expect(one && two, "squares 1 and 2 are not on screen")
      expect(one.fg !== two.fg, `square 1 (${one.fg}) is not dimmer than square 2 (${two.fg})`)
      await clickSquare(c, 1)
      const toast = c.texts.en["tui.jump.timeline"].replace("{{number}}", "1").slice(0, 40)
      const opened = await c.term.wait(/Search timeline|Jump to message/, 5000)
      const after = await c.term.screen()
      await c.term.dump("t4-click-1", "T4: click on attachment-only 1")
      expect(opened !== null && after.has("Search timeline"), "Jump to message did not open")
      expect(after.text.replace(/\s*┃\s*/g, " ").replace(/\s+/g, " ").includes(toast), "no toast naming Jump to message")
      await c.term.key.esc()
      await c.term.settle()
      expect(!(await c.term.screen()).has("Search timeline"), "Jump to message did not close")
      const took = await slashJump(c, 2, /┃ {1,3}second message, with text/)
      await c.term.dump("t4-wp-2", "T4: /wp 2")
      const landed = await c.term.screen()
      // The whole session fits on screen, so nothing scrolls: landing is no "Jump to message" and no toast for 2.
      const refused = c.texts.en["tui.jump.timeline"].replace("{{number}}", "2").slice(0, 40)
      expect(took !== null && !landed.has("Search timeline") && !landed.text.replace(/\s*┃\s*/g, " ").replace(/\s+/g, " ").includes(refused), "/wp 2 did not land on message 2")
      return { status: "PASS", detail: `square 1 fg ${one.fg}, square 2 fg ${two.fg}; click on 1 opened Jump to message with the toast; /wp 2 in ${took.toFixed(2)} s` }
    },
  },
  {
    id: "T5",
    title: "marks",
    run: async (c) => {
      const green = hex(c.markHex.green)
      const blue = hex(c.markHex.blue)
      await c.term.open("long", { fresh: true })
      await clickSquare(c, 40, null, { button: 2 })
      await chooseMark(c, 40, "green")
      let screen = await c.term.screen()
      await c.term.dump("t5-green", "T5: right click on 40, Green")
      expect(hex(screen.cell(40)?.bg) === green, `square 40 is ${screen.cell(40)?.bg}, not ${green}`)
      // The slash command opens the same dialog, here with Green as the current colour.
      await c.term.slash("/wp-mark 40")
      await chooseMark(c, 40, "green")
      screen = await c.term.screen()
      expect(hex(screen.cell(40)?.bg) === green, "/wp-mark 40 → Green did not keep square 40 green")
      await c.term.open("long", { fresh: true })
      screen = await c.term.screen()
      await c.term.dump("t5-after-restart", "T5: after a restart")
      expect(hex(screen.cell(40)?.bg) === green, `after a restart square 40 is ${screen.cell(40)?.bg}`)
      const star = screen.find(" ★", { minX: screen.header().x })
      await c.term.click(star.x + 1, star.y)
      screen = await c.term.screen()
      await c.term.dump("t5-star", "T5: ★ on")
      const shown = screen.grid().cells.map((cell) => cell.label)
      expect(shown.length === 1 && shown[0] === "40", `with ★ the grid shows ${shown.join(",")}`)
      await c.term.click(star.x + 1, star.y)
      screen = await c.term.screen()
      expect(screen.cell(1) && screen.cell(230), "★ off did not bring every square back")
      // W2: a mark set as soon as the terminal starts must not wipe the marks saved before.
      // No settling: the right click goes out as soon as the numbers are drawn, with the count.
      const started = Date.now()
      await c.term.open("long", { fresh: true, settle: false })
      await clickSquare(c, 45, null, { button: 2, settle: false })
      const clickedAfter = (Date.now() - started) / 1000
      await chooseMark(c, 45, "blue")
      await c.term.open("long", { fresh: true })
      screen = await c.term.screen()
      await c.term.dump("t5-w2", "T5/W2: mark 45 set right at start, after a restart")
      const forty = hex(screen.cell(40)?.bg)
      const fortyFive = hex(screen.cell(45)?.bg)
      const file = join(c.profile.root, ".local/state/opencode/latest/tui/plugin.opencode-waypoints.marks.json")
      const stored = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null
      const book = stored?.sessions?.[`local/${c.sessions.long}`] ?? {}
      expect(forty === green && fortyFive === blue, `W2: after a restart square 40 is ${forty}, square 45 is ${fortyFive}`)
      expect(Object.values(book).sort().join(",") === "blue,green", `W2: on disk ${JSON.stringify(Object.values(book))}`)
      return { status: "PASS", detail: `right click → Green: 40 is ${green}; /wp-mark 40 opens the same dialog; green after a restart; ★ shows only 40; W2: right click on 45 ${clickedAfter.toFixed(2)} s after the terminal started (as soon as the numbers were drawn, no settling), Blue, both kept after a restart (on disk: ${Object.values(book).sort().join(", ")})` }
    },
  },
  {
    id: "T6",
    title: "back",
    run: async (c) => {
      await c.term.open("long", { fresh: true })
      expect((await clickSquare(c, 50, atTop("message 50"))) !== null, "a click on 50 did not land")
      expect((await clickSquare(c, 37, atTop("message 37"))) !== null, "a click on 37 did not land")
      const back = async () => {
        const screen = await c.term.screen()
        const arrow = screen.find(" ↩", { minX: screen.header().x })
        await c.term.click(arrow.x + 1, arrow.y)
      }
      await back()
      const to50 = await c.term.wait(atTop("message 50"), 5000)
      await c.term.dump("t6-back-50", "T6: ↩ after 50 and 37")
      expect(to50 !== null, "↩ did not go back to message 50")
      await back()
      await c.term.settle()
      const screen = await c.term.screen()
      await c.term.dump("t6-back-end", "T6: ↩ again")
      expect(atEnd(screen, "Line 40 of a long reply.") && !atTop("message 50").test(screen.text), "the second ↩ did not go to the end of the conversation")
      // The same ↩ from the palette, three times: a jump dispatches only into the input mode it
      // started in (src/tui/jump.ts), and this one starts as the palette closes.
      const query = c.texts.en["tui.command.back"]
      const times = []
      for (const [round, [first, second]] of [[50, 37], [120, 39], [60, 200]].entries()) {
        expect((await clickSquare(c, first, atTop(`message ${first}`))) !== null, `a click on ${first} did not land`)
        expect((await clickSquare(c, second, atTop(`message ${second}`))) !== null, `a click on ${second} did not land`)
        await c.term.palette(query)
        const started = Date.now()
        await c.term.enterWhen((screen) => screen.paletteHolds(query), `the palette holding "${query}"`)
        const landed = await c.term.wait(atTop(`message ${first}`), 5000)
        await c.term.dump(`t6-palette-back-${round + 1}`, `T6: ${query} after ${first} and ${second}`)
        expect(landed !== null, `"${query}" from the palette did not go back to message ${first} (after ${first}, ${second})`)
        times.push(`${first}, ${second} → ${first} in ${((Date.now() - started) / 1000).toFixed(2)} s`)
      }
      return { status: "PASS", detail: `50, 37, ↩ → message 50, ↩ → the end; "${query}" from the palette: ${times.join("; ")}` }
    },
  },
  {
    id: "T7",
    title: "compaction",
    run: async (c) => {
      await c.term.open("thirty")
      const screen = await c.term.screen()
      await c.term.dump("t7-compaction", "T7: thirty, compacted after 15")
      const at = screen.cell(15)
      const next = screen.cell(16)
      expect(at?.compaction && next, `no compaction after 15: ${JSON.stringify(screen.grid()?.lines.map((line) => line.text ?? line.cells.map((cell) => cell.label).join(" ")))}`)
      expect(screen.grid().cells.filter((cell) => cell.compaction).length === 1, "another compaction is drawn")
      // Its text shows on the row under it while the mouse is on it, and nothing moves.
      await c.term.move(at.compaction, at.y)
      const over = await c.term.screen()
      await c.term.dump("t7-compaction-hover", "T7: the mouse on the compaction")
      const says = c.texts.en["compaction.manual"].split(" · ")[0]
      const text = over.find(new RegExp(`${escape(says)}.*(?= *$)`), { minX: at.x - 2 })
      expect(text?.y === at.y + 1, `no "${says}" on the row under the compaction`)
      expect(over.cell(16).x === next.x && over.cell(16).y === next.y, "the numbers moved under the mouse")
      await c.term.move(at.compaction, at.y + 12)
      const away = await c.term.screen()
      expect(away.grid().lines.every((line) => line.kind === "cells"), "the text stayed after the mouse left")
      return { status: "PASS", detail: `"│" between 15 and 16 (row ${at.y}); under the mouse "${text.text}", gone after it` }
    },
  },
  {
    id: "T8",
    title: "days",
    run: async (c) => {
      // Not the minute-based zone of dev/check.mjs: the terminal's engine ignores a POSIX TZ (see
      // the "yesterday" seed). Days 1–15 are one day before 16–30, which is a new day in any zone.
      await c.term.open("yesterday")
      const screen = await c.term.screen()
      await c.term.dump("t8-days", "T8: 1–15 yesterday, 16–30 today")
      const grid = screen.grid()
      const texts = grid.lines.filter((line) => line.kind === "text")
      const [first, second] = [screen.cell(1), screen.cell(16)]
      expect(texts.length === 2, `the days are ${JSON.stringify(texts.map((line) => line.text))}`)
      expect(texts[0].y === first.y - 1 && texts[1].y === second.y - 1 && screen.cell(15).y < texts[1].y, `days on rows ${texts.map((line) => line.y)}, 1 on ${first.y}, 15 on ${screen.cell(15).y}, 16 on ${second.y}`)
      return { status: "PASS", detail: texts.map((line) => `"${line.text}" on row ${line.y}`).join(", ") + `; 1 on row ${first.y}, 16 on row ${second.y}` }
    },
  },
  {
    id: "T9",
    title: "narrow",
    run: async (c) => {
      // ctrl+x b writes `session.sidebar` into the terminal's cli.json (2.6.6): put it back after.
      const cli = join(c.profile.env.XDG_CONFIG_HOME, "opencode", "cli.json")
      const saved = readFileSync(cli, "utf8")
      try {
        return await narrow(c, cli)
      } finally {
        await c.term.stop()
        writeFileSync(cli, saved)
      }
    },
  },
  {
    id: "T10",
    title: "subagent",
    run: async (c) => {
      await c.term.open("child", { ready: /subagent task 2/ })
      await sleep(2000)
      const screen = await c.term.screen()
      await c.term.dump("t10-subagent", "T10: the child session")
      expect(!screen.header(), "a grid shows in the subagent's session")
      expect(!/error/i.test(screen.text), "an error shows on screen")
      // No keys are typed in the child's view: it has no prompt, and letters there are the
      // terminal's shortcuts. Escape goes up to the parent, where diagnostics must have no problem.
      await c.term.key.esc()
      const parent = await c.term.wait(/Waypoints · 2\b/, 10_000)
      await c.term.dump("t10-parent", "T10: Escape, the parent")
      expect(parent !== null, "Escape did not lead to the parent's grid")
      const diag = await c.term.diagnose()
      expect(diag.seen && diag.problems === "None", `diagnostics: ${diag.lines.join(" | ") || "did not open"}`)
      return { status: "PASS", detail: `no grid and no error in the child; then the parent: \"Waypoints · 2\", diagnostics: ${diag.lines.find((line) => line.startsWith("Problems")) ?? "?"}` }
    },
  },
  {
    id: "T11",
    title: "pending",
    run: async (c) => {
      await c.term.open("pending", { fresh: true })
      const id = c.sessions.pending
      let detail = ""
      await fetch(`${c.mockBase}/hold`, { method: "POST" })
      try {
        // Sent by the check, not by Waypoints: 6 is held at the fake provider, 7 waits behind it.
        await c.api.post(`/api/session/${id}/prompt`, { text: "pending 6" })
        await c.term.wait(/┃ {1,3}pending 6/, 10_000)
        await c.api.post(`/api/session/${id}/prompt`, { text: "pending 7" })
        const queued = await c.term.wait(/\d {2,6}· *\n/, 10_000)
        const screen = await c.term.screen()
        await c.term.dump("t11-pending", "T11: 7 queued while 6 is held")
        expect(queued !== null, "no pending square ·")
        const grid = screen.grid()
        const dot = grid.cells.find((cell) => cell.label === "·")
        const one = screen.cell(1)
        expect(dot.number === undefined && dot.fg !== one.fg, `the pending square is ${dot.fg}, square 1 is ${one.fg}`)
        const took = await slashJump(c, 3, atTop("pending 3"))
        await c.term.dump("t11-wp-3", "T11: /wp 3 while 7 waits")
        expect(took !== null, "/wp 3 did not land on pending 3")
        detail = `steer: "${grid.header.text}", squares ${grid.cells.map((cell) => cell.label).join(" ")}; pending fg ${dot.fg} vs ${one.fg}; /wp 3 in ${took.toFixed(2)} s`
        // A jump dispatches once (src/tui/jump.ts). 0.6.0 at 67ccdde dispatched again up to 2 s later,
        // and with a queue prompt sent meanwhile that opened Jump to message. Nothing may open after
        // the landing, and the jump must stay where it landed.
        await sleep(2500)
        const after = await c.term.screen({ settle: false })
        expect(!after.has("Search timeline") && atTop("pending 3").test(after.text), "after the jump again, /wp 3 is no longer at pending 3, or Jump to message opened")
        // A "queue" prompt is in the terminal's store too, but drawn under the transcript ("1 queued
        // · …"), and its navigation does not walk over it: the jump must open Jump to message, never
        // land on a wrong message.
        await c.term.wait(/┃ {1,3}pending 7/, 5000)
        await c.api.post(`/api/session/${id}/prompt`, { text: "pending 8", delivery: "queue" })
        const shown = await c.term.wait(/queued · pending 8/, 10_000)
        expect(shown !== null, "the queue prompt 8 is not shown as queued")
        await c.term.settle()
        await c.term.type("/wp 3")
        await c.term.settle(0.4, 3)
        await c.term.enterWhen((screen) => screen.promptText() === "/wp 3", 'the box where you type holding "/wp 3"')
        // Read without settling: the agent's spinner keeps the screen moving past the toast's life.
        const timeline = await c.term.wait(/Search timeline/, 5000)
        const refused = c.texts.en["tui.jump.timeline"].replace("{{number}}", "3").slice(0, 40)
        const toasted = await c.term.wait(refused, 5000)
        await c.term.dump("t11-queue-wp-3", "T11: /wp 3 with the queue prompt 8")
        expect(timeline !== null, "with a queue prompt /wp 3 did not open Jump to message")
        expect(toasted !== null, "with a queue prompt /wp 3 gave no toast naming Jump to message")
        await c.term.key.esc()
        await c.term.settle()
        detail += `; queue: 8 shown as "1 queued · pending 8", /wp 3 opened Jump to message with the toast`
      } finally {
        await fetch(`${c.mockBase}/release`, { method: "POST" }).catch(() => {})
        await c.api.post(`/api/experimental/session/${id}/wait`).catch(() => {})
      }
      // Only the check's own three prompts were sent: "/wp 3" ran as a command, it was not sent.
      await c.api.post(`/api/experimental/session/${id}/wait`)
      const sent = (await c.api.messages(id)).filter((message) => message.type === "user").map((message) => JSON.stringify(message).match(/pending \d+|\/wp[^"]*/)?.[0])
      expect(sent.join(",") === "pending 1,pending 2,pending 3,pending 4,pending 5,pending 6,pending 7,pending 8", `the session's messages are ${sent.join(",")}`)
      return { status: "PASS", detail: `${detail}; afterwards the session has exactly pending 1–8` }
    },
  },
  {
    id: "T12",
    title: "config",
    run: async (c) => {
      const found = []
      for (const where of ["opencode.json", "cli.json"]) {
        await configure(c, where)
        const mark = logMark(c)
        await c.term.open("long", { fresh: true })
        const screen = await c.term.screen()
        await c.term.dump(`t12-${where}`, `T12: the package only in ${where}`)
        const log = logErrorsSince(mark)
        expect(screen.cell(230), `with the package only in ${where} there is no grid`)
        expect(log.errors.length === 0, `errors in the log with ${where}: ${log.errors.slice(0, 3).join(" / ")}`)
        found.push(`${where}: "${screen.header().text}", no error in ${log.lines} new log lines`)
      }
      return { status: "PASS", detail: found.join("; ") }
    },
  },
  {
    id: "T13",
    title: "language",
    run: async (c) => {
      await c.term.open("long", { fresh: true, env: { LANG: "es_ES.UTF-8" } })
      await c.term.palette("Waypoints")
      const screen = await c.term.screen()
      await c.term.dump("t13-palette-es", "T13: LANG=es_ES.UTF-8, the palette")
      await c.term.key.esc()
      // Spanish, not English: the terminal's own texts have a Spanish dictionary entry since 0.6.
      const toggle = c.texts.es["tui.command.toggle"]
      const diagnose = c.texts.es["command.diagnose"]
      expect(toggle && toggle !== c.texts.en["tui.command.toggle"], `tui.command.toggle has no Spanish text in src/i18n.ts`)
      expect(screen.has(diagnose), `the palette has no "${diagnose}"`)
      expect(screen.has(toggle), `the palette has no "${toggle}"`)
      expect(!screen.has(c.texts.en["tui.command.toggle"]), `the palette still has the English "${c.texts.en["tui.command.toggle"]}"`)
      return { status: "PASS", detail: `"${diagnose}" and "${toggle}", no "${c.texts.en["tui.command.toggle"]}"` }
    },
  },
  {
    id: "T15",
    title: "first jump",
    run: async (c) => {
      // The first jump in a terminal just opened: its store gets the session's pages then, and the
      // terminal lays out markdown replies and the compaction summary after that. Seen in 0.6.0 at
      // 517042e: each of these four landed on the wrong message, silently (question 1, or inside the
      // summary). Each case gets a fresh terminal and one jump; the screen is read once it has been
      // quiet, at least SETTLED_AFTER ms after the jump.
      const SETTLED_AFTER = 3000
      const { turns } = demo.en
      const cases = [["click", 4], ["click", 7], ["wp", 9], ["click", 2]]
      const results = []
      const wrong = []
      for (let round = 1; round <= 3; round++) {
        for (const [how, n] of cases) {
          await c.term.open("markdown", { fresh: true, ready: /Waypoints · 10\b/ })
          const want = atTop(turns[n - 1][0].slice(0, 24))
          const started = Date.now()
          const first = how === "click" ? await clickSquare(c, n, want, { timeout: SETTLED_AFTER }) : await slashJump(c, n, want, SETTLED_AFTER)
          const rest = SETTLED_AFTER - (Date.now() - started)
          if (rest > 0) await sleep(rest)
          const screen = await c.term.screen()
          const name = `t15-r${round}-${how}-${n}`
          const right = want.test(screen.text)
          if (!right) {
            await c.term.dump(name, `T15: round ${round}, first ${how} on ${n}, WRONG`)
            const top = screen.lines.slice(1, 6).map((line) => line.slice(0, 60).trim()).find((line) => /^┃\s+\S/.test(line))
            wrong.push(`r${round} ${how} ${n} → ${top ? `"${top.slice(0, 40)}"` : "no question at the top"}`)
          } else if (round === 1) await c.term.dump(name, `T15: round ${round}, first ${how} on ${n}`)
          results.push(`${how === "wp" ? "/wp" : "click"} ${n}: ${right ? (first === null ? "late" : `${first.toFixed(2)} s`) : "WRONG"}`)
        }
      }
      expect(wrong.length === 0, `${wrong.length} of 12 first jumps landed wrong: ${wrong.join("; ")}`)
      return { status: "PASS", detail: `12 of 12 first jumps right (time until the target first showed at the top): ${results.join(", ")}` }
    },
  },
  {
    id: "T16",
    title: "palette",
    run: async (c) => {
      // A jump must never dispatch into a dialog: at b163463 a jump's second dispatch closed the
      // palette opened right after it had landed (N1), and what was typed next went to the box where
      // you type. Each round, in a fresh terminal: (A) the palette opens right after the first jump to
      // a far square, inside the wait for the layout; (B) then a second jump lands, and the palette
      // opens as soon as it has. Both times it must still be open 2.5 s later. Nothing may be sent.
      const { turns } = demo.en
      const count = async () => (await c.api.messages(c.sessions.markdown)).length
      const before = await count()
      const rounds = []
      const stillOpen = async (name, note) => {
        await sleep(2500)
        const screen = await c.term.screen({ settle: false })
        await c.term.dump(name, note)
        const open = screen.paletteOpen()
        await c.term.key.esc()
        await c.term.settle()
        expect(open, `${note}: the palette was closed (prompt: ${JSON.stringify(screen.promptText())})`)
        expect(!(await c.term.screen()).paletteOpen(), `${note}: Escape did not close the palette`)
      }
      for (let round = 1; round <= 3; round++) {
        await c.term.open("markdown", { fresh: true, ready: /Waypoints · 10\b/ })
        const two = (await c.term.screen()).cell(2)
        expect(two, "square 2 is not on screen")
        await c.term.click(two.x + Math.floor(two.width / 2), two.y)
        await c.term.write("\x10")
        await stillOpen(`t16-r${round}-a`, `round ${round} (A), Ctrl+P right after a first click on 2`)
        const seven = atTop(turns[6][0].slice(0, 24))
        const took = await clickSquare(c, 7, seven)
        expect(took !== null, `round ${round} (B): a click on 7 did not land`)
        await c.term.write("\x10")
        await stillOpen(`t16-r${round}-b`, `round ${round} (B), Ctrl+P as soon as a click on 7 had landed`)
        rounds.push(`round ${round}: open 2.5 s after (A) and (B)`)
      }
      // A jump picked in the palette still lands: the jump starts once its number dialog has closed.
      await c.term.open("markdown", { fresh: true, ready: /Waypoints · 10\b/ })
      const query = c.texts.en["tui.command.jump"]
      await c.term.palette(query)
      await c.term.enterWhen((screen) => screen.paletteHolds(query), `the palette holding "${query}"`)
      await c.term.settle()
      await c.term.type("7")
      await c.term.settle()
      await c.term.enterWhen((screen) => screen.dialogHolds("7"), 'the number dialog holding "7"')
      const landed = await c.term.wait(atTop(turns[6][0].slice(0, 24)), 5000)
      await c.term.dump("t16-palette-jump", `T16: ${query} 7`)
      expect(landed !== null, `${query} 7 did not land on message 7`)
      const after = await count()
      expect(after === before, `the session has ${after} messages, not ${before}: something was sent`)
      return { status: "PASS", detail: `${rounds.join("; ")}; "${query}" 7 landed in ${landed.toFixed(2)} s; ${after} messages before and after` }
    },
  },
  {
    id: "T18",
    title: "find by words",
    run: async (c) => {
      await c.term.open("long")
      const count = async () => (await c.api.messages(c.sessions.long)).length
      const before = await count()
      const run = async (text) => {
        await c.term.type(text)
        await c.term.settle(0.4, 3)
        await c.term.enterWhen((screen) => screen.promptText() === text, `the box where you type holding "${text}"`)
      }
      // One match: straight to it.
      await run("/wp message 137")
      const one = await c.term.wait(atTop("message 137"), 8000)
      await c.term.dump("t18-one", "T18: /wp message 137")
      expect(one !== null, "/wp message 137 did not land on message 137")
      // Several: a list to pick from, newest first.
      await run("/wp MESSAGE 22")
      const listed = await c.term.wait(c.texts.en["find.title"], 5000)
      const list = await c.term.screen()
      await c.term.dump("t18-list", "T18: /wp MESSAGE 22")
      expect(listed !== null && list.has("229  message 229"), "/wp MESSAGE 22 gave no list with message 229")
      await c.term.type("message 122")
      await c.term.settle(0.4, 3)
      await c.term.dump("t18-picked", "T18: message 122 typed in the list")
      await c.term.enterWhen((screen) => screen.has("122  message 122"), "the list holding message 122")
      const picked = await c.term.wait(atTop("message 122"), 8000)
      expect(picked !== null, "picking message 122 did not land on it")
      // None: a toast, and nothing sent.
      await run("/wp nothing like this")
      const toast = await c.term.wait("No message found for", 5000)
      await c.term.dump("t18-none", "T18: /wp nothing like this")
      expect(toast !== null, "no toast for words no message has")
      await sleep(1500)
      const after = await count()
      expect(after === before, `the session has ${after} messages, not ${before}: something was sent`)
      return { status: "PASS", detail: `one match in ${one.toFixed(2)} s, a list for several, a toast for none; ${after} messages before and after` }
    },
  },
  {
    id: "T17",
    title: "can't run",
    run: async (c) => {
      // When the part can't run (here: a copy of the bundle that needs one more thing than any
      // terminal has), /wp 7 must stay Waypoints' command: a toast that points to diagnostics, and
      // nothing sent to the agent. Before, the commands were disabled and /wp 7 went as a message.
      const forced = join(c.profile.root, "pkg", "forced", "opencode-waypoints")
      rmSync(dirname(forced), { recursive: true, force: true })
      mkdirSync(dirname(forced), { recursive: true })
      cpSync(c.pkg, forced, { recursive: true })
      const bundle = join(forced, "tui", "index.tsx")
      const source = readFileSync(bundle, "utf8")
      expect(source.split("var NEEDS = [").length === 2, "the bundle has no single NEEDS list to extend")
      writeFileSync(bundle, source.replace("var NEEDS = [", 'var NEEDS = [\n  ["check.forced", () => false],'))
      const original = c.pkg
      const count = async () => (await c.api.messages(c.sessions.long)).length
      const before = await count()
      c.pkg = forced
      try {
        await configure(c, "cli.json")
        await c.term.open("long", { fresh: true, ready: /message \d+|Line \d+ of a long reply/ })
        await sleep(1500)
        expect(!(await c.term.screen()).header(), "a grid shows although the part can't run")
        const text = "/wp 7"
        await c.term.type(text)
        await c.term.settle(0.4, 3)
        await c.term.enterWhen((screen) => screen.promptText() === text, `the box where you type holding "${text}"`)
        const toast = c.texts.en["tui.unavailable"].replace("{{command}}", c.texts.en["command.diagnose"])
        const words = toast.split(" ").slice(0, 4).join(" ")
        const shown = await c.term.wait(words, 5000)
        await c.term.dump("t17-wp-7", "T17: /wp 7 when the part can't run")
        await sleep(2000)
        const after = await count()
        const diag = await c.term.diagnose("t17-diagnose")
        expect(after === before, `/wp 7 was sent: the session has ${after} messages, not ${before}`)
        expect(shown !== null, `no toast "${words}…" after /wp 7`)
        const lacks = diag.text.split("\n").find((line) => line.includes("check.forced"))?.replace(/^[\s┃]+|[\s┃]+$/g, "")
        expect(lacks !== undefined, `diagnostics does not name what is missing: ${diag.lines.join(" | ")}`)
        return { status: "PASS", detail: `no grid; /wp 7 → toast "${toast}" in ${shown.toFixed(2)} s, ${after} messages before and after; diagnostics: "${lacks}"` }
      } finally {
        c.pkg = original
        await c.term.stop()
        await configure(c, "cli.json")
      }
    },
  },
]

const FINAL = {
  id: "T14",
  title: "never changes",
  run: async (c) => {
    await c.term.stop()
    const changed = []
    for (const [name, before] of Object.entries(c.ids)) {
      const after = (await c.api.messages(c.sessions[name])).map((message) => message.id)
      if (after.join() !== before.join()) changed.push(`${name} (${before.length} → ${after.length})`)
    }
    expect(changed.length === 0, `messages changed in ${changed.join(", ")}`)
    return { status: "PASS", detail: `${Object.keys(c.ids).length} sessions, ${Object.values(c.ids).reduce((sum, ids) => sum + ids.length, 0)} messages, identical${c.sessions.pending ? " (pending is left out: T11 sends there itself)" : ""}` }
  },
}

const NPM_STEPS = [
  {
    id: "N1",
    title: "npm",
    run: async (c) => {
      await c.term.open("long", { fresh: true })
      let screen = await c.term.screen()
      await c.term.dump("n1-grid", "N1: the installed copy")
      expect(screen.header()?.text === "Waypoints · 230" && screen.cell(1) && screen.cell(230), `grid: ${screen.header()?.text ?? "none"}`)
      const times = []
      for (const n of [50, 37, 180]) {
        const took = await clickSquare(c, n, atTop(`message ${n}`))
        expect(took !== null && took <= 2, `a click on ${n}: ${took === null ? "did not land" : `${took.toFixed(2)} s`}`)
        times.push(`${n}: ${took.toFixed(2)} s`)
      }
      const diag = await c.term.diagnose()
      expect(diag.problems === "None", `diagnostics: ${diag.lines.join(" | ")}`)
      return { status: "PASS", detail: `${c.installed}; "Waypoints · 230", 1 and 230 on screen; clicks ${times.join(", ")}; ${diag.lines[0]}` }
    },
  },
]

/** T9: at 100 columns the sidebar is hidden; ctrl+x b shows it, and the grid in it. */
async function narrow(c, cli) {
  await c.term.open("long", { cols: 100, rows: SIZE.rows, ready: /message \d+|Line \d+ of a long reply/ })
  let screen = await c.term.screen()
  await c.term.dump("t9-narrow", "T9: 100 columns")
  expect(!screen.header(), "the grid shows at 100 columns before the sidebar is opened")
  // The guides: `/wp 37` and `/wp-mark 37` work with the sidebar hidden.
  const took = await slashJump(c, 37, atTop("message 37"))
  await c.term.dump("t9-narrow-wp-37", "T9: /wp 37 with the sidebar hidden")
  expect(took !== null, "/wp 37 did not land on message 37 with the sidebar hidden")
  const purple = hex(c.markHex.purple)
  await c.term.slash("/wp-mark 37")
  await chooseMark(c, 37, "purple", "t9-narrow-mark-37")
  const file = join(c.profile.root, ".local/state/opencode/latest/tui/plugin.opencode-waypoints.marks.json")
  const stored = () => Object.values((existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null)?.sessions?.[`local/${c.sessions.long}`] ?? {})
  const onDisk = async (want) => {
    for (const end = Date.now() + 3000; Date.now() < end; await sleep(100)) if (want(stored())) break
    return stored()
  }
  const marked = await onDisk((values) => values.includes("purple"))
  expect(marked.includes("purple"), `/wp-mark 37 → Purple with the sidebar hidden: on disk ${JSON.stringify(marked)}`)
  await c.term.write("\x18")
  await c.term.write("b")
  const shown = await c.term.wait(/Waypoints · 230/, 5000)
  screen = await c.term.screen()
  await c.term.dump("t9-narrow-sidebar", "T9: ctrl+x b")
  expect(shown !== null && screen.cell(230), "ctrl+x b did not show the grid")
  expect(hex(screen.cell(37)?.bg) === purple, `square 37 is ${screen.cell(37)?.bg}, not ${purple}, once the sidebar shows`)
  await c.term.settle()
  const written = JSON.parse(readFileSync(cli, "utf8")).session
  // Leave the session's marks as T5 left them.
  await c.term.slash("/wp-mark 37")
  await chooseMark(c, 37, "remove")
  const left = await onDisk((values) => !values.includes("purple"))
  expect(!left.includes("purple"), `Remove mark did not remove 37's mark: on disk ${JSON.stringify(left)}`)
  return { status: "PASS", detail: `no grid at 100 columns; with the sidebar hidden /wp 37 landed in ${took.toFixed(2)} s and /wp-mark 37 → Purple was saved (on disk: ${marked.sort().join(", ")}); ctrl+x b → "${screen.header().text}", ${screen.grid().cells.length} squares, 37 in ${purple}; mark removed after (the terminal wrote session ${JSON.stringify(written)} into its cli.json; put back)` }
}

/**
 * The 230 session does not fit: `‹` says under the mouse what it shows, a click turns the page and
 * `›` turns it back. The arrow stays under the mouse, and its text moves nothing.
 */
async function turnPages(c, first) {
  const says = (from, to) => c.texts.en["gap.label"].replace("{{from}}", from).replace("{{to}}", to)
  const arrow = (screen, label) => screen.grid().cells.find((cell) => cell.label === label)
  const plain = (screen) => screen.grid().cells.map((cell) => `${cell.label}@${cell.x},${cell.y}`).join(" ")
  const range = (screen) => screen.grid().cells.flatMap((cell) => cell.number ?? []).slice(1, -1)
  const back = arrow(first, "‹")
  expect(back && !arrow(first, "›"), "the latest page has no ‹, or has a ›")
  await c.term.move(back.x, back.y)
  const over = await c.term.screen()
  await c.term.dump("t1-arrow-hover", "T1: the mouse on ‹")
  const text = says(2, range(first)[0] - 1)
  const tip = over.find(text)
  expect(tip?.y === back.y + 1, `no "${text}" on the row under ‹`)
  expect(over.cell(230)?.y === first.cell(230).y && !over.has("█"), "the grid moved, or the sidebar got a scroll bar, under the mouse")
  await c.term.click(back.x, back.y)
  const before = await c.term.screen()
  await c.term.dump("t1-page-before", "T1: a click on ‹")
  const forth = arrow(before, "›")
  expect(before.cell(2) && forth && !arrow(before, "‹"), `after ‹ the grid shows ${plain(before).slice(0, 80)}`)
  const seen = range(before).at(-1)
  await c.term.move(forth.x, forth.y)
  const next = says(seen + 1, 229)
  expect((await c.term.screen()).find(next)?.y === forth.y - 1, `no "${next}" on the row over ›`)
  await c.term.click(forth.x, forth.y)
  await c.term.move(forth.x, first.header().y - 3)
  const again = await c.term.screen()
  expect(plain(again) === plain(first), "› did not come back to the latest page")
  return `‹ "${text}" → 2–${seen}, › "${next}" → back`
}

/**
 * A click on an arrow, `‹` or `›`, moves the window: squares hidden before show. The window's focus is
 * kept in memory: sidebarScroll stops the terminal at its end, so the next step starts without it.
 */
async function gapClick(c) {
  const labels = (grid) => grid.cells.map((cell) => cell.label)
  const before = (await c.term.screen()).grid()
  expect(before, "M28 at 160×16: no grid")
  const gap = before.cells.find((cell) => cell.kind === "gap")
  expect(gap, `M28 at 160×16: no arrow to click among ${labels(before).join(" ")}`)
  await c.term.click(gap.x + Math.floor(gap.width / 2), gap.y)
  await c.term.settle()
  const screen = await c.term.screen()
  await c.term.dump("t1-gap-click", "T1: 160×16, a click on the first arrow")
  const after = screen.grid()
  expect(after, "no grid after a click on the arrow")
  const shown = labels(after).filter((label) => !/[‹›]/.test(label) && !labels(before).includes(label))
  expect(shown.length > 0, `a click on the arrow did not move the window: ${labels(before).join(" ")} → ${labels(after).join(" ")}`)
  return `arrow click: ${labels(before).join(" ")} → ${labels(after).join(" ")}`
}

/**
 * M28: on a short screen the grid runs past the bottom of the sidebar, which can then be scrolled.
 * Scrolling moves the grid's top, from which its rows are worked out: it must not grow without bound.
 */
async function sidebarScroll(c) {
  const out = []
  for (const rows of [16, 11]) {
    await c.term.resize(SIZE.cols, rows)
    await c.term.settle(0.5, 10)
    const seen = []
    const states = {}
    const look = async (what) => {
      const screen = await c.term.screen()
      const grid = screen.grid()
      const state = grid ? `header row ${grid.header.y}, ${grid.lines.length} rows/${grid.cells.length} squares` : "no header"
      states[what] = state
      seen.push(`${what} ${state}`)
      return screen
    }
    const screen = await look("start")
    await c.term.dump(`t1-m28-${rows}`, `M28: 160×${rows}`)
    const anchor = screen.find("Context") ?? screen.find("waypoints · long", { minX: 100 })
    const x = anchor ? anchor.x + 2 : SIZE.cols - 20
    const y = Math.max(2, Math.floor(rows / 2))
    for (let i = 1; i <= 3; i++) {
      await c.term.wheel(x, y, "down", 3)
      await look(`down×${3 * i}`)
    }
    await c.term.dump(`t1-m28-${rows}-scrolled`, `M28: 160×${rows}, the sidebar scrolled down`)
    await c.term.wheel(x, y, "up", 12)
    await look("up×12")
    out.push(`160×${rows}: ${seen.join(", ")}`)
    // Bounded: once scrolled, more scrolling changes nothing; at 160×16 the grid fits and never goes.
    const scrolled = [states["down×3"], states["down×6"], states["down×9"]]
    expect(scrolled.every((state) => state === scrolled[0]), `M28 at 160×${rows}: the grid changed while scrolling: ${seen.join(", ")}`)
    if (rows === 16) {
      expect(Object.values(states).every((state) => state === states.start && state !== "no header"), `M28 at 160×16: ${seen.join(", ")}`)
      out.push(`160×16 ${await gapClick(c)}`)
    }
  }
  await c.term.resize(SIZE.cols, SIZE.rows)
  await c.term.settle(0.5, 10)
  // The click on an arrow moved the window: the next step opens a fresh terminal (gapClick).
  await c.term.stop()
  return out.join("; ")
}

// ---- Setup.

/** This checkout's built package, copied out of the checkout (whose node_modules the terminal must not see). */
function packageFolder(c) {
  const dir = join(c.profile.root, "pkg", "opencode-waypoints")
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const { name, version, description, license, exports } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name, version, description, license, type: "module", exports }, null, 2) + "\n")
  for (const part of ["tui", "gui"]) cpSync(join(repo, part), join(dir, part), { recursive: true })
  return dir
}

/** The package named in one place only: the server's opencode.json, or the terminal's cli.json. */
async function configure(c, where) {
  const cli = join(c.profile.env.XDG_CONFIG_HOME, "opencode", "cli.json")
  if (where === "cli.json") {
    await writeConfig(c.profile)
    writeFileSync(cli, JSON.stringify({ plugins: [c.pkg] }, null, 2) + "\n")
  } else {
    await writeConfig(c.profile, { plugins: [c.pkg] })
    rmSync(cli, { force: true })
  }
  await c.profile.exec(CLI, ["reload"], { timeout: 60_000 })
  await sleep(1000)
}

/** The dictionaries of `languages` (English and Spanish unless named) and the mark colours, read from the source the bundle is built from. */
function sourceTexts(languages = ["en", "es"]) {
  const source = readFileSync(join(repo, "src/i18n.ts"), "utf8")
  const block = (name) => {
    const start = source.indexOf(`const ${name}`)
    const end = source.indexOf("\n}\n", start)
    const out = {}
    for (const match of source.slice(start, end).matchAll(/^\s*"([^"]+)":\s*"((?:[^"\\]|\\.)*)",?$/gm)) out[match[1]] = JSON.parse(`"${match[2]}"`)
    return out
  }
  const colors = readFileSync(join(repo, "src/view/colors.ts"), "utf8")
  const markHex = {}
  for (const match of colors.matchAll(/(\w+): \{ fill: "(#[0-9a-f]{6})"/g)) markHex[match[1]] = match[2]
  return { texts: Object.fromEntries(languages.map((language) => [language, block(language)])), markHex }
}

/** The first line of a run: which commit's built files it uses, and whether tui/ and gui/ differ from it. */
async function bundleLine() {
  try {
    const git = (...args) => promisify(execFile)("git", args, { cwd: repo }).then(({ stdout }) => stdout.trim())
    const head = await git("rev-parse", "--short", "HEAD")
    const changed = await git("status", "--porcelain", "--", "tui/", "gui/")
    return changed === "" ? `bundle ${head}: tui/ and gui/ have no diff against it` : `bundle ${head}, but tui/ or gui/ differ from it:\n${changed}`
  } catch (error) {
    return `bundle unknown: ${error}`
  }
}

async function main() {
  const opts = parse(process.argv.slice(2))
  const results = []
  let failedSetup = null
  console.log(await bundleLine())
  const defaultShots = join(repo, "notas.local/evidencia/2026-12-21-terminal/check")
  try {
    const bin = await python()
    await inProfile(
      async (profile) => {
        const shots = opts.shots ?? (existsSync(dirname(defaultShots)) ? defaultShots : join(profile.root, "shots"))
        mkdirSync(shots, { recursive: true })
        console.log(`profile ${profile.root}`)
        console.log(`shots in ${shots}`)
        console.log(`terminal ${TUI}: ${(await profile.exec(TUI, ["--version"])).stdout.trim()}`)
        const mock = await startMock(profile.ports.mock)
        const c = { profile, shots, opts, prefix: opts.via === "npm" ? "npm-" : "", mockBase: `http://127.0.0.1:${profile.ports.mock}/v1`, ...sourceTexts() }
        try {
          await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
          c.api = apiClient(profile)
          c.driver = startDriver(profile, bin)
          c.term = terminal(c)
          try {
            if (opts.via === "npm") {
              console.log("seeding…")
              c.sessions = await seed(c.api, profile, { names: ["long"] })
              c.ids = await idsOf(c, ["long"])
              await installFromRegistry(c, async () => runSteps([...NPM_STEPS, FINAL], c, opts, results))
              return
            }
            if (opts.via === "copy") {
              console.log("seeding…")
              c.sessions = await seed(c.api, profile, { names: ["long"] })
              c.ids = await idsOf(c, ["long"])
              await localCopies(c, opts, results)
              await runSteps([FINAL], c, opts, results)
              return
            }
            console.log("seeding…")
            c.sessions = await seed(c.api, profile, { names: ["long", "thirty", "attachments", "subagent", "yesterday", "pending", "markdown"] })
            c.ids = await idsOf(c, ["long", "thirty", "attachments", "parent", "child", "yesterday", "markdown"])
            c.pkg = packageFolder(c)
            await configure(c, "cli.json")
            await runSteps([...STEPS, FINAL], c, opts, results)
          } finally {
            await c.term.stop()
            await c.driver.close()
          }
        } finally {
          await fetch(`${c.mockBase}/release`, { method: "POST" }).catch(() => {})
          await new Promise((done) => mock.close(done))
        }
      },
      { keep: opts.keep },
    )
  } catch (error) {
    failedSetup = error
    console.error(`ERROR ${error.message}`)
  }
  const count = (status) => results.filter((result) => result.status === status).length
  console.log(`\n${count("PASS")} PASS · ${count("FAIL")} FAIL · ${count("SKIP")} SKIP`)
  const notPassed = results.filter((result) => result.status !== "PASS")
  if (notPassed.length) console.log(`not passed: ${notPassed.map((result) => `${result.id} (${result.status})`).join(", ")}${opts.only && !count("FAIL") ? " — SKIP allowed with --only" : ""}`)
  process.exitCode = failedSetup || count("FAIL") > 0 || (count("SKIP") > 0 && !opts.only) ? 1 : 0
}

async function idsOf(c, names) {
  const ids = {}
  for (const name of names) ids[name] = (await c.api.messages(c.sessions[name])).map((message) => message.id)
  return ids
}

/**
 * A local copy of this commit as people get one: `git archive HEAD` extracted in the profile (what
 * a ZIP or a clone holds, .git aside). With `modules`, `npm ci --ignore-scripts` runs inside it,
 * as in a contributor's clone: then it has its own solid-js and @opentui next to tui/.
 */
async function localCopy(c, modules) {
  const { profile } = c
  const base = join(profile.root, "copies")
  const dir = join(base, modules ? "with-node-modules" : "plain", "opencode-waypoints")
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const tar = join(base, "head.tar")
  if (!existsSync(tar)) await run("git", ["archive", "--format=tar", "-o", tar, "HEAD"], { cwd: repo })
  await run("tar", ["-xf", tar, "-C", dir])
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
  expect(pkg.private === true && pkg.devDependencies?.["solid-js"] && existsSync(join(dir, "tsconfig.json")), "the copy lacks the full package.json or tsconfig.json")
  expect(readFileSync(join(dir, "tui/index.tsx")).equals(readFileSync(join(repo, "tui/index.tsx"))), "the copy's tui/index.tsx differs from the checkout's: build and commit first")
  let detail = `git archive HEAD: package.json private with devDependencies, tsconfig.json`
  if (modules) {
    const bin = join(profile.root, "bin")
    for (const name of ["node", "npm"]) if (!existsSync(join(bin, name))) symlinkSync(join(dirname(process.execPath), name), join(bin, name))
    // The public registry and a cache of the profile's own: the user's ~/.npmrc and cache are not read.
    await profile.exec(join(bin, "npm"), ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: dir,
      env: { npm_config_registry: "https://registry.npmjs.org/", npm_config_cache: join(profile.root, "npm-cache"), npm_config_userconfig: join(profile.root, "no-npmrc") },
      timeout: 600_000,
    })
    const version = (name) => JSON.parse(readFileSync(join(dir, "node_modules", name, "package.json"), "utf8")).version
    detail += `, npm ci --ignore-scripts: solid-js ${version("solid-js")}, @opentui/solid ${version("@opentui/solid")}, @opentui/core ${version("@opentui/core")} in its node_modules`
  }
  return { dir, detail }
}

/** T1 and T2 on each local copy, named in cli.json and then in opencode.json; then T12 with it. */
async function localCopies(c, opts, results) {
  const steps = Object.fromEntries(STEPS.map((step) => [step.id, step]))
  for (const modules of [false, true]) {
    const name = modules ? "copy+modules" : "copy"
    const setup = { id: `${name} setup`, title: modules ? "a clone with node_modules" : "a ZIP or a clone" }
    await runSteps([{ ...setup, run: async () => ({ status: "PASS", detail: ((c.copy = await localCopy(c, modules)), c.copy.detail) }) }], c, { ...opts, only: null }, results)
    if (results.at(-1).status !== "PASS") continue
    c.pkg = c.copy.dir
    for (const where of ["cli.json", "opencode.json"]) {
      await configure(c, where)
      await c.term.stop()
      // The screens of each copy and place, apart: the steps name their dumps the same way.
      c.prefix = `${name}-${where.replace(".json", "")}-`
      const tagged = ["T1", "T2"].filter((id) => !opts.only || opts.only.has(id)).map((id) => ({ ...steps[id], id: `${name} ${where} ${id}` }))
      await runSteps(tagged, c, { ...opts, only: null }, results)
    }
    c.prefix = `${name}-`
    if (!opts.only || opts.only.has("T12")) await runSteps([{ ...steps.T12, id: `${name} T12` }], c, { ...opts, only: null }, results)
    await c.term.stop()
  }
  c.prefix = ""
}

/** Packs this checkout, serves it from a throwaway registry and installs it as a user would. */
async function installFromRegistry(c, body) {
  const { profile } = c
  const bin = join(profile.root, "bin")
  for (const name of ["node", "npm"]) if (!existsSync(join(bin, name))) symlinkSync(join(dirname(process.execPath), name), join(bin, name))
  await profile.exec(process.execPath, [join(repo, "scripts/build.mjs")], { cwd: repo })
  // `npm pack` keeps what it packs in its cache. In the profile's own cache (~/.npm) the install
  // could take the archive from there and never download it, so packing uses a cache of its own.
  const packCache = join(profile.root, "pack-cache")
  await profile.exec(process.execPath, [join(repo, "scripts/pack.mjs")], { cwd: profile.root, env: { npm_execpath: "", npm_config_cache: packCache } })
  const { name, version } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))
  const tarball = `${name}-${version}.tgz`
  const registry = await serveRegistry(join(profile.root, tarball))
  try {
    writeFileSync(join(profile.root, ".npmrc"), `registry=${registry.url}\n`)
    const added = await profile.exec(CLI, ["plugin", "add", name], { env: { NPM_CONFIG_REGISTRY: registry.url }, timeout: 300_000 })
    console.log(`opencode plugin add: ${(added.stdout + added.stderr).trim().split("\n").at(-1)}`)
    // The archive came from the registry: its download is among the requests.
    expect(registry.requests.includes(`GET /${name}/-/${tarball}`), `the archive was not downloaded from the registry: ${registry.requests.join(", ")}`)
    const config = JSON.parse(readFileSync(join(profile.env.XDG_CONFIG_HOME, "opencode/opencode.json"), "utf8"))
    const cli = join(profile.env.XDG_CONFIG_HOME, "opencode/cli.json")
    expect(!existsSync(cli), "a cli.json exists: the grid could come from somewhere else")
    // The copy the terminal runs: OpenCode's npm cache in the profile, byte for byte this checkout's build.
    const cache = join(profile.env.XDG_CACHE_HOME, "opencode/npm")
    const copies = existsSync(cache) ? readdirSync(cache, { recursive: true }).filter((path) => String(path).endsWith("node_modules/opencode-waypoints/tui/index.tsx")) : []
    expect(copies.length === 1, `installed copies of tui/index.tsx: ${copies.length}`)
    const same = readFileSync(join(cache, copies[0])).equals(readFileSync(join(repo, "tui/index.tsx")))
    expect(same, "the installed tui/index.tsx differs from this checkout's")
    c.installed = `opencode.json plugins ${JSON.stringify(config.plugins)}, no cli.json; installed in ~/.cache/opencode/npm, tui/index.tsx identical to the checkout's; registry: ${registry.requests.join(", ")}`
    await profile.exec(CLI, ["reload"], { timeout: 60_000 })
    await body()
  } finally {
    await registry.close()
  }
}

async function runSteps(steps, c, opts, results) {
  for (const step of steps) {
    if (opts.only && !opts.only.has(step.id)) continue
    let result
    const started = Date.now()
    try {
      result = (await step.run(c)) ?? { status: "PASS", detail: "" }
    } catch (error) {
      result = { status: "FAIL", detail: error?.message ?? String(error) }
      await c.term.dump(`${step.id.toLowerCase()}-fail`, `${step.id} failed: ${result.detail}`).catch(() => {})
    }
    const line = `${result.status} ${step.id} ${step.title}${result.detail ? ` — ${result.detail}` : ""}`
    results.push({ id: step.id, ...result, seconds: (Date.now() - started) / 1000 })
    console.log(line)
  }
}

// Probes and dev/tui scripts reuse the driver and the terminal without running the check.
export { python, startDriver, terminal, Screen, packageFolder, configure, sourceTexts, atTop }

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main()
