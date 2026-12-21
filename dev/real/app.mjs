// Runs OpenCode Desktop 2.6 in a disposable profile on a private headless gnome-shell.
//
// Usage:
//   node dev/real/app.mjs smoke OUT.png [--plugin-dir DIR]...
//       One launch: profile, compositor, app, one screenshot, then everything is closed.
//   node dev/real/app.mjs hold [--seed NAME[,NAME...]]
//       Keeps a profile, its compositor, background service and fake model provider up and
//       prints the profile folder. Stops on SIGINT/SIGTERM or when <profile>/stop appears,
//       then closes everything and checks the real profile.
//   node dev/real/app.mjs launch PROFILE [--plugin-dir DIR]... [--env NAME=VALUE]...
//       Runs the app in a held profile until SIGINT/SIGTERM.
//   node dev/real/app.mjs exec PROFILE -- COMMAND [ARGS...]
//       Runs a command with the held profile's environment and display (`node` is this Node).
import { spawn } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { writeFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { startCompositor } from "./compositor.mjs"
import { APP, CLI, assertRealHomeUnchanged, createProfile, leftoverProfiles, snapshotRealHome } from "./profile.mjs"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "../..")
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

/**
 * Starts the profile's background service (unless `service: false`), then the app with one
 * --plugin-dir per folder and any other `args`. OpenCode Desktop 2.6.1 honours only the first
 * --plugin-dir; a folder whose subfolders are plugins loads them all.
 */
export async function launchApp(profile, compositor, { pluginDirs = [], args: extra = [], env = {}, name = "app", service = true } = {}) {
  if (service) await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
  const args = [...pluginDirs.flatMap((dir) => ["--plugin-dir", resolve(dir)]), ...extra]
  const app = profile.spawn(name, APP, args, { env: { ...compositor.env, ...env } })
  await sleep(500)
  if (app.child.exitCode !== null) throw new Error(`The app exited at once (${app.child.exitCode}); see ${app.log}`)
  return { log: app.log, child: app.child, stop: app.stop }
}

/** Runs python3 -I with one of the tools of this folder against the compositor's bus. */
export async function tool(profile, compositor, script, ...args) {
  const { stdout } = await profile.exec("python3", ["-I", join(here, script), ...args.map(String)], { env: compositor.env, timeout: 60_000 })
  return stdout.trim()
}

/** gnome-shell starts in the overview. A click on the app's window leaves it and gives the window focus. */
export async function focusWindow(profile, compositor) {
  return tool(profile, compositor, "input.py", "click", ...(compositor.focus ?? [700, 300]))
}

export async function seedSessions(profile, names) {
  const ids = {}
  for (const name of names) {
    const { stdout } = await profile.exec(process.execPath, [join(repo, "dev/seed.mjs"), name], { timeout: 600_000, cwd: repo })
    ids[name] = stdout.trim()
  }
  return ids
}

function options(argv) {
  const out = { pluginDirs: [], env: {}, seed: [], rest: [] }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--plugin-dir") out.pluginDirs.push(argv[++i])
    else if (argv[i] === "--env") {
      const [name, ...value] = argv[++i].split("=")
      out.env[name] = value.join("=")
    } else if (argv[i] === "--seed") out.seed.push(...argv[++i].split(",").filter(Boolean))
    else if (argv[i] === "--") {
      out.command = argv.slice(i + 1)
      break
    } else out.rest.push(argv[i])
  }
  return out
}

function held(root) {
  const file = join(resolve(root), "harness.json")
  if (!existsSync(file)) throw new Error(`No held profile at ${root}`)
  return JSON.parse(readFileSync(file, "utf8"))
}

const SIGNALS = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 }

/** Marks an error as one about keeping the profile apart from the real one. */
function profileCheck(error) {
  const tagged = error instanceof Error ? error : new Error(String(error))
  tagged.profileCheck = true
  return tagged
}

/**
 * Runs `body(profile, untilStopped)` in a new disposable profile. However the run ends (the body returns
 * or throws, an error escapes it, or SIGINT, SIGTERM or SIGHUP arrives), the profile is closed and
 * deleted and the real profile is compared with a snapshot taken before the profile existed.
 * `untilStopped(file)` waits for a signal or for `file` to appear; a signal while waiting is a normal stop.
 * An error about keeping the profile apart (it could not be made or deleted, or the real profile
 * changed) carries `profileCheck: true`, so a caller running several profiles can stop at once.
 */
export async function inProfile(body, { keep = false } = {}) {
  const before = await snapshotRealHome().catch((caught) => {
    throw profileCheck(caught)
  })
  const creating = createProfile()
  let creationFailed = false
  let profile = null
  let waiting = false
  let signalled = null
  let stop
  const stopped = new Promise((done) => (stop = done))
  let ending = null
  const end = (error) => (ending ??= finish(error))

  async function finish(error) {
    const problems = error ? [error] : []
    // What went wrong keeping the profile apart, as opposed to what went wrong in the body.
    const apart = []
    profile ??= await creating.catch(() => null) // a profile that failed to build has removed itself
    try {
      await profile?.close({ keep })
    } catch (caught) {
      apart.push(caught)
    }
    if (profile && keep) console.log(`profile stopped and kept for inspection: ${profile.root} (delete it with rm -rf when done)`)
    else if (profile && existsSync(profile.root)) apart.push(new Error(`Profile still there: ${profile.root}`))
    else if (profile) console.log(`profile closed and removed: ${profile.root}`)
    try {
      await assertRealHomeUnchanged(before)
    } catch (caught) {
      apart.push(caught)
    }
    problems.push(...apart)
    if (!problems.length) return
    const thrown = new Error(problems.map((problem) => problem?.message ?? String(problem)).join("\n"))
    throw apart.length || creationFailed ? profileCheck(thrown) : thrown
  }

  const onSignal = (signal) => {
    if (waiting) return stop(signal)
    if (signalled) return // already closing; a second Ctrl+C must not cut the cleanup short
    signalled = signal
    console.error(`${signal}: closing the profile`)
    end(null)
      .catch((caught) => console.error(caught.message))
      .finally(() => process.exit(SIGNALS[signal]))
  }
  const onCrash = (caught) => {
    console.error(caught?.stack ?? String(caught))
    end(caught)
      .catch((problem) => console.error(problem.message))
      .finally(() => process.exit(1))
  }
  const untilStopped = (file) =>
    new Promise((done) => {
      waiting = true
      const timer = setInterval(() => existsSync(file) && stop("stop file"), 500)
      stopped.then((why) => {
        clearInterval(timer)
        done(why)
      })
    })

  for (const signal of Object.keys(SIGNALS)) process.on(signal, onSignal)
  process.on("uncaughtException", onCrash)
  process.on("unhandledRejection", onCrash)
  let error = null
  try {
    profile = await creating.catch((caught) => {
      creationFailed = true
      throw caught
    })
    await body(profile, untilStopped)
  } catch (caught) {
    error = caught
  }
  // After an interrupt the signal handler finishes the cleanup and exits.
  if (signalled) return new Promise(() => {})
  try {
    await end(error)
  } finally {
    for (const signal of Object.keys(SIGNALS)) process.off(signal, onSignal)
    process.off("uncaughtException", onCrash)
    process.off("unhandledRejection", onCrash)
  }
}

async function smoke(out, opts) {
  await inProfile(async (profile) => {
    const compositor = await startCompositor(profile)
    await launchApp(profile, compositor, { pluginDirs: opts.pluginDirs })
    await sleep(Number(process.env.WAYPOINTS_SMOKE_WAIT ?? 20) * 1000)
    await focusWindow(profile, compositor)
    await sleep(1500)
    console.log(await tool(profile, compositor, "shot.py", resolve(out)))
  })
}

async function hold(opts) {
  await inProfile(async (profile, untilStopped) => {
    const { start } = await import("../mock-provider.mjs")
    const mock = await start(profile.ports.mock)
    try {
      const compositor = await startCompositor(profile)
      await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
      const state = { root: profile.root, env: profile.env, ports: profile.ports, display: compositor.env, sessions: {} }
      const save = () => writeFile(join(profile.root, "harness.json"), JSON.stringify(state, null, 2))
      await save()
      const sessions = (state.sessions = await seedSessions(profile, opts.seed))
      await save()
      console.log(JSON.stringify({ root: profile.root, sessions }))
      await untilStopped(join(profile.root, "stop"))
    } finally {
      await new Promise((done) => mock.close(done))
    }
  })
}

async function launch(root, opts) {
  const state = held(root)
  const args = opts.pluginDirs.flatMap((dir) => ["--plugin-dir", resolve(dir)])
  const env = { ...state.env, ...state.display, ...opts.env }
  const child = spawn(APP, args, { env, cwd: state.root, detached: true, stdio: "inherit" })
  const stop = () => {
    try {
      process.kill(-child.pid, "SIGTERM")
    } catch {}
  }
  process.once("SIGINT", stop)
  process.once("SIGTERM", stop)
  await new Promise((done) => child.once("exit", done))
}

async function exec(root, command) {
  const state = held(root)
  const [program, ...args] = command
  const child = spawn(program === "node" ? process.execPath : program, args, { env: { ...state.env, ...state.display }, stdio: "inherit" })
  const code = await new Promise((done) => child.once("exit", (status) => done(status ?? 1)))
  process.exitCode = code
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [command, ...argv] = process.argv.slice(2)
  const opts = options(argv)
  try {
    if (command === "smoke") await smoke(opts.rest[0] ?? "smoke.png", opts)
    else if (command === "hold") await hold(opts)
    else if (command === "launch") await launch(opts.rest[0], opts)
    else if (command === "exec") await exec(opts.rest[0], opts.command ?? [])
    else throw new Error("Usage: node dev/real/app.mjs smoke|hold|launch|exec ... (see the top of this file)")
  } catch (error) {
    console.error(error.message)
    const left = leftoverProfiles()
    if (left.length) console.error(`Profiles left in /tmp/opencode: ${left.join(" ")}`)
    process.exitCode = 1
  }
}
