// Checks Waypoints inside the real OpenCode Desktop 2.6, headless, in a disposable profile
// (dev/real/). Seeds sessions, launches the app with Waypoints and a helper plugin, drives it
// through the app's inspect socket and the helper, and prints one line per step:
// `PASS|FAIL|SKIP <id> <detail>`, then the totals. The profile is always closed and deleted, and
// the real OpenCode profile is compared before and after.
//
// Usage: node dev/check.mjs [--via folder|npm] [--keep] [--big] [--only ID,ID...] [--shots DIR]
//   --via folder  Waypoints from this checkout's gui/ (default).
//   --via npm     Waypoints packed and installed from a throwaway local registry: checks the
//                 consent dialog and that the installed copy draws the strip.
//   --keep        Stops everything but keeps the profile folder, and prints its path.
//   --big         Also seeds a session of 3000 messages for the performance step (a few minutes).
//   --only        Runs only these steps (setup still runs; a step that needs an earlier one may fail).
//   --shots DIR   Where shots go. Default: notas.local/evidencia/2026-12-17-waypoints-0.3/check/ when
//                 that folder exists, else the profile (deleted with it).
//
// Exit code 1 on any FAIL, on any SKIP (unless --only), on a setup error, or when the real
// profile changed. The summary lists every step that did not pass.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { serve as serveRegistry } from "./local-registry.mjs"
import { start as startMock } from "./mock-provider.mjs"
import { connectInspector, helperChannel } from "./check/drive.mjs"
import { STEPS, NPM_STEPS } from "./check/steps.mjs"
import { focusWindow, inProfile, launchApp, tool } from "./real/app.mjs"
import { startCompositor } from "./real/compositor.mjs"
import { CLI } from "./real/profile.mjs"

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function parse(argv) {
  const opts = { via: "folder", keep: false, big: false, only: null, shots: null }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === "--via") opts.via = argv[++i]
    else if (arg === "--keep") opts.keep = true
    else if (arg === "--big") opts.big = true
    else if (arg === "--only") opts.only = new Set(argv[++i].split(","))
    else if (arg === "--shots") opts.shots = resolve(argv[++i])
    else throw new Error(`Unknown option ${arg}. See the top of dev/check.mjs.`)
  }
  if (!["folder", "npm"].includes(opts.via)) throw new Error("--via takes folder or npm")
  return opts
}

// ---- The profile's own server, over HTTP (basic auth with the service password the profile wrote).

export function apiClient(profile) {
  const { password } = JSON.parse(readFileSync(join(profile.env.XDG_CONFIG_HOME, "opencode/service.json"), "utf8"))
  const auth = `Basic ${Buffer.from(`opencode:${password}`).toString("base64")}`
  const base = `http://127.0.0.1:${profile.ports.server}`
  async function call(method, path, body) {
    const response = await fetch(base + path, { method, headers: { authorization: auth, ...(body !== undefined ? { "content-type": "application/json" } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await response.text()
    const json = text ? JSON.parse(text) : undefined
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text.slice(0, 200)}`)
    return json && typeof json === "object" && "data" in json ? json.data : json
  }
  return {
    get: (path) => call("GET", path),
    post: (path, body = {}) => call("POST", path, body),
    del: (path) => call("DELETE", path),
    /** Every message of a session, oldest first, as Waypoints reads them (pages of 200 from the newest). */
    async messages(sessionID) {
      const all = []
      let cursor
      for (let page = 0; page < 100; page++) {
        const query = `limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`
        const response = await fetch(`${base}/api/session/${sessionID}/message?${query}`, { headers: { authorization: auth } })
        const body = await response.json()
        all.push(...body.data)
        cursor = body.cursor?.next
        if (!cursor || body.data.length === 0) break
      }
      return all.reverse()
    },
  }
}

/** A session's numbering, worked out the way the design says: user messages in the server's order. */
export function numbering(messages) {
  const users = messages.filter((message) => message.type === "user")
  const numberOf = new Map(users.map((message, index) => [message.id, index + 1]))
  const answerOf = new Map()
  let current
  for (const message of messages) {
    if (message.type === "user") current = numberOf.get(message.id)
    else if (message.type === "assistant" && current !== undefined) answerOf.set(message.id, current)
  }
  return { users: users.map((message) => message.id), numberOf, answerOf, all: messages }
}

// ---- Sessions.

async function seed(api, profile, opts) {
  const sandbox = join(profile.root, "work", "sandbox")
  const create = (title, extra = {}) => api.post("/api/session", { title, location: { directory: sandbox }, ...extra })
  const prompt = async (id, text, extra = {}) => {
    const item = await api.post(`/api/session/${id}/prompt`, { text, ...extra })
    await api.post(`/api/experimental/session/${id}/wait`)
    return item.id
  }
  const compact = async (id) => {
    await api.post(`/api/session/${id}/compact`, {})
    await api.post(`/api/experimental/session/${id}/wait`)
  }
  const many = async (id, from, to, text) => {
    for (let i = from; i <= to; i++) await prompt(id, text(i))
  }
  const timed = async (name, fn) => {
    const started = Date.now()
    const value = await fn()
    console.log(`seeded ${name} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
    return value
  }
  const sessions = {}
  const jobs = [
    timed("short (3)", async () => {
      sessions.short = (await create("waypoints · short")).id
      await many(sessions.short, 1, 3, (i) => `short ${i}`)
    }),
    timed("long (230)", async () => {
      sessions.long = (await create("waypoints · long")).id
      await many(sessions.long, 1, 230, (i) => (i % 10 === 0 ? `message ${i}, long reply please` : `message ${i}`))
    }),
    timed("compacted (12, compaction after 6)", async () => {
      sessions.compacted = (await create("waypoints · compacted")).id
      await many(sessions.compacted, 1, 6, (i) => `before compaction ${i}`)
      await compact(sessions.compacted)
      await many(sessions.compacted, 7, 12, (i) => `after compaction ${i}`)
    }),
    timed("attachments (2, the first attachment only)", async () => {
      sessions.attachments = (await create("waypoints · attachments")).id
      const uri = `data:text/plain;base64,${Buffer.from("an attached note\n").toString("base64")}`
      await prompt(sessions.attachments, "", { files: [{ uri, name: "note.txt" }] })
      await prompt(sessions.attachments, "second message, with text")
    }),
    timed("subagent (a parent and its child)", async () => {
      sessions.parent = (await create("waypoints · parent")).id
      await prompt(sessions.parent, "parent 1")
      await prompt(sessions.parent, "parent 2")
      sessions.child = (await api.post("/api/session", { title: "waypoints · subagent", parentID: sessions.parent })).id
      for (let i = 1; i <= 2; i++) await prompt(sessions.child, `subagent task ${i}`)
      await api.post(`/api/experimental/session/${sessions.parent}/wait`)
    }),
    // Two days: the second half starts 3 s after the next whole minute, and the app runs in a time
    // zone whose midnight is that minute (POSIX TZ with minutes, which the app and its engine honour).
    timed("days (30, the day changes between 15 and 16)", async () => {
      sessions.days = (await create("waypoints · days")).id
      await many(sessions.days, 1, 8, (i) => `first day ${i}`)
      await compact(sessions.days)
      await many(sessions.days, 9, 15, (i) => `first day ${i}`)
      const split = (Math.floor(Date.now() / 60_000) + 1) * 60_000
      await sleep(split + 3000 - Date.now())
      await many(sessions.days, 16, 30, (i) => `second day ${i}`)
      sessions.split = split
    }),
  ]
  if (opts.big)
    jobs.push(
      timed("big (3000)", async () => {
        sessions.big = (await create("waypoints · big")).id
        await many(sessions.big, 1, 3000, (i) => `big ${i}`)
      }),
    )
  await Promise.all(jobs)
  return sessions
}

/** A POSIX TZ whose local midnight is the minute `ms` falls on: "<WPT>-05:37" is UTC+05:37. */
export function midnightAt(ms) {
  const minuteOfDay = Math.floor((ms % 86_400_000) / 60_000)
  let offset = (1440 - minuteOfDay) % 1440
  if (offset > 840) offset -= 1440
  const abs = Math.abs(offset)
  const hhmm = `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`
  return `<WPT>${offset >= 0 ? "-" : "+"}${hhmm}`
}

// ---- The app.

/** The plugins folder the app gets with --plugin-dir: the app honours one, and loads every plugin folder in it. */
export function pluginsFolder(profile, helper, withWaypoints) {
  const dir = join(profile.root, "plugins")
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  cpSync(join(repo, "dev/check/plugin"), join(dir, "check"), { recursive: true })
  writeFileSync(join(dir, "check", "cfg.js"), `module.exports = ${JSON.stringify(helper.cfg)}\n`)
  if (withWaypoints) symlinkSync(join(repo, "gui"), join(dir, "waypoints"))
  return dir
}

export function createApp(profile, compositor, helper, { plugins, tz }) {
  let launched = 0
  const app = {
    process: null,
    ins: null,
    async launch(env = {}) {
      if (app.process) await app.stop()
      launched++
      // A fresh log per launch: replies and the helper's "ready" are this launch's.
      if (existsSync(helper.log) && readFileSync(helper.log, "utf8")) renameSync(helper.log, `${helper.log}.${launched - 1}`)
      writeFileSync(helper.log, "")
      const socket = join(profile.root, "run", `inspect-${launched}.sock`)
      app.process = await launchApp(profile, compositor, { pluginDirs: [plugins], args: ["--inspect-socket", socket], env: { ...(tz ? { TZ: tz } : {}), ...env }, name: `app-${launched}`, service: false })
      const setup = await helper.ready()
      app.ins = await connectInspector(socket)
      await focusWindow(profile, compositor)
      await sleep(1000)
      return setup
    },
    async stop() {
      app.ins?.close()
      app.ins = null
      await app.process?.stop()
      app.process = null
    },
  }
  return app
}

async function main() {
  const opts = parse(process.argv.slice(2))
  const results = []
  let failedSetup = null
  const defaultShots = join(repo, "notas.local/evidencia/2026-12-17-waypoints-0.3/check")
  try {
    await inProfile(
      async (profile) => {
        const shots = opts.shots ?? (existsSync(defaultShots) ? defaultShots : join(profile.root, "shots"))
        mkdirSync(shots, { recursive: true })
        console.log(`profile ${profile.root}`)
        console.log(`shots in ${shots}`)
        const mock = await startMock(profile.ports.mock)
        try {
          const compositor = await startCompositor(profile)
          await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
          const api = apiClient(profile)
          const helper = helperChannel(profile.root)
          const context = { profile, compositor, api, helper, shots, opts, mock, repo, numbering, tool: (...args) => tool(profile, compositor, ...args) }

          if (opts.via === "npm") {
            context.sessions = {}
            context.sessions.short = (await api.post("/api/session", { title: "waypoints · short", location: { directory: join(profile.root, "work", "sandbox") } })).id
            for (let i = 1; i <= 3; i++) {
              await api.post(`/api/session/${context.sessions.short}/prompt`, { text: `short ${i}` })
              await api.post(`/api/experimental/session/${context.sessions.short}/wait`)
            }
            // Pack this checkout, serve it from a throwaway registry and install it as a user would.
            // npm and node come from this Node, linked into the profile's own bin (on its PATH).
            const bin = join(profile.root, "bin")
            mkdirSync(bin, { recursive: true })
            for (const name of ["node", "npm"]) if (!existsSync(join(bin, name))) symlinkSync(join(dirname(process.execPath), name), join(bin, name))
            await profile.exec(process.execPath, [join(repo, "scripts/build.mjs")], { cwd: repo })
            await profile.exec(process.execPath, [join(repo, "scripts/pack.mjs")], { cwd: profile.root, env: { npm_execpath: "" } })
            const { name, version } = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"))
            const registry = await serveRegistry(join(profile.root, `${name}-${version}.tgz`))
            context.registry = registry
            try {
              writeFileSync(join(profile.root, ".npmrc"), `registry=${registry.url}\n`)
              const added = await profile.exec(CLI, ["plugin", "add", name], { env: { NPM_CONFIG_REGISTRY: registry.url }, timeout: 300_000 })
              console.log(`opencode plugin add: ${(added.stdout + added.stderr).trim().split("\n").at(-1)}`)
              const plugins = pluginsFolder(profile, helper, false)
              context.app = createApp(profile, compositor, helper, { plugins })
              context.setup = await context.app.launch()
              await runSteps(NPM_STEPS, context, opts, results)
            } finally {
              await context.app?.stop()
              await registry.close()
            }
            return
          }

          console.log("seeding…")
          context.sessions = await seed(api, profile, opts)
          context.tz = midnightAt(context.sessions.split)
          const plugins = pluginsFolder(profile, helper, true)
          context.app = createApp(profile, compositor, helper, { plugins, tz: context.tz })
          context.setup = await context.app.launch()
          try {
            await runSteps(STEPS, context, opts, results)
          } finally {
            await context.app.stop()
          }
        } finally {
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
  // A skipped step was not checked: in a full run it fails the run. With --only a step may skip
  // because the step it needs did not run.
  const notPassed = results.filter((result) => result.status !== "PASS")
  if (notPassed.length) console.log(`not passed: ${notPassed.map((result) => `${result.id} (${result.status})`).join(", ")}${opts.only && !count("FAIL") ? " — SKIP allowed with --only" : ""}`)
  process.exitCode = failedSetup || count("FAIL") > 0 || (count("SKIP") > 0 && !opts.only) ? 1 : 0
}

async function runSteps(steps, context, opts, results) {
  for (const step of steps) {
    if (opts.only && !opts.only.has(step.id)) continue
    let result
    try {
      result = (await step.run(context)) ?? { status: "PASS", detail: "" }
    } catch (error) {
      result = { status: "FAIL", detail: error?.message ?? String(error) }
    }
    const line = `${result.status} ${step.id} ${step.title}${result.detail ? ` — ${result.detail}` : ""}`
    results.push({ id: step.id, ...result })
    console.log(line)
    context.helper.mark(line)
  }
}

// dev/screenshots.mjs imports the profile, app and server helpers above without running the check.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main()
