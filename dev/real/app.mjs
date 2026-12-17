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

/** Starts the profile's background service, then the app with one --plugin-dir per folder. */
export async function launchApp(profile, compositor, { pluginDirs = [], env = {}, name = "app" } = {}) {
  await profile.exec(CLI, ["service", "start"], { timeout: 60_000 })
  const args = pluginDirs.flatMap((dir) => ["--plugin-dir", resolve(dir)])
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
  return tool(profile, compositor, "input.py", "click", 700, 300)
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

function untilSignal(stopFile) {
  return new Promise((done) => {
    const finish = () => {
      clearInterval(timer)
      done()
    }
    process.once("SIGINT", finish)
    process.once("SIGTERM", finish)
    const timer = setInterval(() => stopFile && existsSync(stopFile) && finish(), 500)
  })
}

/** Until the returned function is called, SIGINT or SIGTERM closes the profile before Node exits. */
function closeOnSignal(profile) {
  const handler = () => profile.close().finally(() => process.exit(130))
  process.once("SIGINT", handler)
  process.once("SIGTERM", handler)
  return () => {
    process.off("SIGINT", handler)
    process.off("SIGTERM", handler)
  }
}

async function smoke(out, opts) {
  const before = await snapshotRealHome()
  const profile = await createProfile()
  const release = closeOnSignal(profile)
  let error
  try {
    const compositor = await startCompositor(profile)
    await launchApp(profile, compositor, { pluginDirs: opts.pluginDirs })
    await sleep(Number(process.env.WAYPOINTS_SMOKE_WAIT ?? 20) * 1000)
    await focusWindow(profile, compositor)
    await sleep(1500)
    console.log(await tool(profile, compositor, "shot.py", resolve(out)))
  } catch (caught) {
    error = caught
  } finally {
    await profile.close()
    release()
  }
  await assertRealHomeUnchanged(before)
  if (existsSync(profile.root)) throw new Error(`Profile still there: ${profile.root}`)
  if (error) throw error
  console.log("real profile unchanged; profile removed")
}

async function hold(opts) {
  const before = await snapshotRealHome()
  const profile = await createProfile()
  let release = closeOnSignal(profile)
  let error
  try {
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
      release()
      release = () => {}
      await untilSignal(join(profile.root, "stop"))
    } finally {
      await new Promise((done) => mock.close(done))
    }
  } catch (caught) {
    error = caught
  } finally {
    await profile.close()
    release()
  }
  await assertRealHomeUnchanged(before)
  if (error) throw error
  console.log("closed; real profile unchanged; profile removed")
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
