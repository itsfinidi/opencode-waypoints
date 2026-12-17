// A disposable OpenCode profile for checks in the real app. Everything the app, its
// background service and the private compositor write goes under one folder in
// /tmp/opencode, and close() kills what was started there and deletes it.
import { execFile, spawn as spawnChild } from "node:child_process"
import { closeSync, existsSync, lstatSync, openSync, readdirSync, readFileSync } from "node:fs"
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { createServer } from "node:net"
import { userInfo } from "node:os"
import { join } from "node:path"
import { promisify } from "node:util"

const run = promisify(execFile)

export const BASE = "/tmp/opencode"
export const PREFIX = "waypoints-real-"
export const MARKER = ".waypoints-test-profile"
/** The command line interface the app ships. The app itself is /usr/bin/opencode. */
export const CLI = process.env.WAYPOINTS_OPENCODE_CLI ?? "/usr/share/opencode/opencode-cli"
export const APP = process.env.WAYPOINTS_OPENCODE_APP ?? "/usr/bin/opencode"

/** The real home, from the password database: HOME may already point somewhere else. */
export const realHome = () => userInfo().homedir

export function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once("error", reject)
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Variables kept from the caller's environment. Everything else is dropped, so nothing points at the real profile or session. */
const KEEP = ["TZ", "USER", "LOGNAME", "SHELL", "TERM"]

function profileEnv(root, ports) {
  const env = {}
  for (const name of KEEP) if (process.env[name] !== undefined) env[name] = process.env[name]
  Object.assign(env, {
    // The app takes its language from LANG. English unless WAYPOINTS_LANG says otherwise.
    LANG: process.env.WAYPOINTS_LANG ?? "en_US.UTF-8",
    HOME: root,
    XDG_CONFIG_HOME: join(root, ".config"),
    XDG_DATA_HOME: join(root, ".local/share"),
    XDG_STATE_HOME: join(root, ".local/state"),
    XDG_CACHE_HOME: join(root, ".cache"),
    XDG_RUNTIME_DIR: join(root, "run"),
    XDG_DATA_DIRS: "/usr/local/share:/usr/share",
    XDG_CONFIG_DIRS: "/etc/xdg",
    RUNE_DIRS_ROOT: join(root, "rune"),
    OPENCODE_DISABLE_AUTOUPDATE: "1",
    OPENCODE_DB: join(root, ".local/share/opencode/opencode.db"),
    PATH: [join(root, "bin"), "/usr/local/bin", "/usr/bin", "/bin"].join(":"),
    WAYPOINTS_PROFILE: root,
    WAYPOINTS_MOCK_PORT: String(ports.mock),
  })
  // Never inherited: they would reach the real session's display, bus or server.
  for (const name of ["WAYLAND_DISPLAY", "DISPLAY", "DBUS_SESSION_BUS_ADDRESS"]) delete env[name]
  const home = realHome()
  for (const [name, value] of Object.entries(env)) if (value.includes(home)) throw new Error(`${name} points into the real home`)
  return env
}

/** Pids of this user's processes whose environment names this profile. The real app's never do. */
function profilePids(root) {
  const uid = userInfo().uid
  const needles = [`HOME=${root}\0`, `XDG_RUNTIME_DIR=${join(root, "run")}\0`]
  const pids = []
  for (const name of readdirSync("/proc")) {
    if (!/^\d+$/.test(name) || Number(name) === process.pid) continue
    try {
      if (lstatSync(`/proc/${name}`).uid !== uid) continue
      const environ = readFileSync(`/proc/${name}/environ`, "latin1") + "\0"
      if (needles.some((needle) => environ.includes(needle))) pids.push(Number(name))
    } catch {}
  }
  return pids
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function signal(pid, sig) {
  try {
    process.kill(pid, sig)
  } catch {}
}

/**
 * Creates the profile: own HOME, XDG folders, runtime folder, Rune data root, database,
 * service port and a fake model provider port. Nothing in `env` points into the real home.
 */
export async function createProfile() {
  await mkdir(BASE, { recursive: true })
  const root = await mkdtemp(join(BASE, PREFIX))
  const ports = { server: await freePort(), mock: await freePort() }
  const env = profileEnv(root, ports)
  const children = new Set()
  let closing = null

  for (const dir of [".config/opencode", ".local/share/opencode", ".local/state", ".cache", "rune", "bin", "work/sandbox", "logs"])
    await mkdir(join(root, dir), { recursive: true })
  await mkdir(env.XDG_RUNTIME_DIR, { mode: 0o700 })
  await chmod(env.XDG_RUNTIME_DIR, 0o700)
  await writeFile(join(root, MARKER), "")
  // dev/seed.mjs and the app's own scripts call `opencode` for the command line interface.
  await symlink(CLI, join(root, "bin/opencode"))
  await symlink(CLI, join(root, "bin/opencode-cli"))

  const profile = {
    root,
    env,
    ports,
    /** Runs a command in the profile and resolves with its output. */
    async exec(command, args = [], options = {}) {
      return run(command, args, { env: { ...env, ...options.env }, cwd: options.cwd ?? root, timeout: options.timeout ?? 120_000, maxBuffer: 64 * 1024 * 1024 })
    },
    /** Starts a long-running command in its own process group, logged to <root>/logs/<name>.log. close() kills it. */
    spawn(name, command, args = [], options = {}) {
      const log = join(root, "logs", `${name}.log`)
      const out = openSync(log, "a")
      const child = spawnChild(command, args, { env: { ...env, ...options.env }, cwd: options.cwd ?? root, detached: true, stdio: ["ignore", out, out] })
      closeSync(out)
      children.add(child)
      child.once("exit", () => children.delete(child))
      return { child, log, stop: () => stopGroup(child) }
    },
    /** Every caller gets the same promise, so a second close waits for the first. */
    close() {
      closing ??= closeProfile()
      return closing
    },
  }

  async function closeProfile() {
    for (const child of [...children]) await stopGroup(child)
    try {
      await run(CLI, ["service", "stop"], { env, cwd: root, timeout: 15_000 })
    } catch {}
    // The service, gvfs, ibus-daemon and others leave their process group. They still carry this profile's environment.
    for (let round = 0; round < 3; round++) {
      const pids = profilePids(root)
      if (!pids.length) break
      for (const pid of pids) signal(pid, round === 0 ? "SIGTERM" : "SIGKILL")
      for (let i = 0; i < 20 && pids.some(alive); i++) await sleep(100)
    }
    const left = profilePids(root)
    if (!root.startsWith(`${BASE}/${PREFIX}`) || !existsSync(join(root, MARKER))) throw new Error(`Refusing to delete ${root}: not a harness profile`)
    await rm(root, { recursive: true, force: true, maxRetries: 3 })
    if (left.length) throw new Error(`Processes of the profile still running: ${left.join(", ")}`)
  }

  try {
    await profile.exec(CLI, ["service", "set", "port", String(ports.server)])
    await setupSandbox(profile)
    await writeConfig(profile)
  } catch (error) {
    await profile.close().catch(() => {})
    throw error
  }
  return profile
}

async function stopGroup(child) {
  if (child.exitCode !== null || child.signalCode !== null) return
  signal(-child.pid, "SIGTERM")
  for (let i = 0; i < 50 && child.exitCode === null && child.signalCode === null; i++) await sleep(100)
  if (child.exitCode === null && child.signalCode === null) signal(-child.pid, "SIGKILL")
}

async function setupSandbox(profile) {
  const dir = join(profile.root, "work/sandbox")
  await writeFile(join(dir, "README.md"), "# sandbox\n\nSample project for checking Waypoints.\n")
  const git = (...args) => profile.exec("git", ["-C", dir, "-c", "user.name=Waypoints test", "-c", "user.email=test@example.invalid", ...args])
  await git("init", "-q")
  await git("add", "README.md")
  await git("commit", "-qm", "Sample project")
}

/** Global config: no plugins (the app gets them with --plugin-dir) and a fake model provider on loopback. */
export async function writeConfig(profile, extra = {}) {
  const config = {
    $schema: "https://opencode.ai/config.json",
    model: "mock/echo",
    plugins: [],
    providers: {
      mock: {
        name: "Mock",
        package: "@opencode/ai/providers/openai-compatible",
        settings: { baseURL: `http://127.0.0.1:${profile.ports.mock}/v1`, apiKey: "test" },
        models: { echo: { name: "Echo", limit: { context: 200000, output: 8000 } } },
      },
    },
    ...extra,
  }
  await writeFile(join(profile.env.XDG_CONFIG_HOME, "opencode/opencode.json"), JSON.stringify(config, null, 2) + "\n")
}

// ---- The real profile must not change.

/** Paths under the real home that the checks must never touch, and the entries the user's own running app rewrites in them. */
const WATCHED = [
  { dir: ".config/opencode", deep: true, ignore: [] },
  { dir: ".local/share/rune-opencode.stable", deep: true, ignore: [/^opencode\.sqlite(-wal|-shm)?$/, /^last-exit\.bin$/] },
  // The user's own server writes all over this folder: only its top level is compared, by name, and the database files by presence.
  { dir: ".local/share/opencode", deep: false, ignore: [/^opencode\.db(-wal|-shm)?$/, /^(log|snapshot|tool-output|worktree|repos|shell|storage)$/] },
  { dir: ".config/ai.opencode.desktop", deep: false, ignore: "modified" },
]

function walk(dir, deep, out, prefix = "") {
  let names
  try {
    names = readdirSync(join(dir, prefix))
  } catch {
    return
  }
  for (const name of names) {
    const rel = prefix ? `${prefix}/${name}` : name
    let stat
    try {
      stat = lstatSync(join(dir, rel), { bigint: true })
    } catch {
      continue
    }
    out[rel] = `${stat.mtimeNs}:${stat.isDirectory() ? "dir" : stat.size}`
    if (deep && stat.isDirectory()) walk(dir, deep, out, rel)
  }
}

/** The mtimes of the watched folders of the real profile, and of what is inside them. Paths are relative to the real home. */
export async function snapshotRealHome() {
  const home = realHome()
  const snapshot = {}
  for (const { dir, deep } of WATCHED) {
    const root = join(home, dir)
    const entries = {}
    let self = null
    try {
      self = String(lstatSync(root, { bigint: true }).mtimeNs)
    } catch {}
    walk(root, deep, entries)
    snapshot[dir] = { self, entries }
  }
  return JSON.stringify(snapshot)
}

/** The changes since `before` that the user's own running app does not explain. */
export function realHomeChanges(before, after) {
  const a = JSON.parse(before)
  const b = JSON.parse(after)
  const changes = []
  for (const { dir, ignore } of WATCHED) {
    const old = a[dir] ?? { self: null, entries: {} }
    const now = b[dir] ?? { self: null, entries: {} }
    if (old.self !== now.self) changes.push(`${dir}: folder changed (an entry was added, removed or renamed)`)
    const names = new Set([...Object.keys(old.entries), ...Object.keys(now.entries)])
    for (const name of names) {
      const was = old.entries[name]
      const is = now.entries[name]
      if (was === is) continue
      if (was === undefined) changes.push(`${dir}/${name}: added`)
      else if (is === undefined) changes.push(`${dir}/${name}: removed`)
      else if (ignore === "modified") continue
      else if (!ignore.some((pattern) => pattern.test(name))) changes.push(`${dir}/${name}: modified`)
    }
  }
  return changes
}

/** Throws when the real profile changed in a way its own running app does not explain. */
export async function assertRealHomeUnchanged(before) {
  const changes = realHomeChanges(before, await snapshotRealHome())
  if (changes.length) throw new Error(`The real profile changed:\n${changes.join("\n")}`)
}

/** Harness profiles left behind by a run that could not clean up. */
export function leftoverProfiles() {
  try {
    return readdirSync(BASE).filter((name) => name.startsWith(PREFIX)).map((name) => join(BASE, name))
  } catch {
    return []
  }
}
