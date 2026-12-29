// A disposable OpenCode profile for checks in the real app. Everything the app, its
// background service and the private compositor write goes under one folder in
// /tmp/opencode, and close() kills what was started there and deletes it.
import { execFile, spawn as spawnChild } from "node:child_process"
import { closeSync, existsSync, lstatSync, openSync, readdirSync, readFileSync } from "node:fs"
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { createServer } from "node:net"
import { userInfo } from "node:os"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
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
  const ports = { server: await freePort(), mock: await freePort() }
  // The environment is checked before the folder exists: a refusal leaves nothing behind.
  const env = profileEnv(join(BASE, `${PREFIX}XXXXXX`), ports)
  const root = await mkdtemp(join(BASE, PREFIX))
  Object.assign(env, profileEnv(root, ports))
  const children = new Set()
  let closing = null

  // Nothing runs in the folder yet: if it cannot be set up, it is simply removed.
  try {
    for (const dir of [".config/opencode", ".local/share/opencode", ".local/state", ".cache", "rune", "bin", "work/sandbox", "logs"])
      await mkdir(join(root, dir), { recursive: true })
    await mkdir(env.XDG_RUNTIME_DIR, { mode: 0o700 })
    await chmod(env.XDG_RUNTIME_DIR, 0o700)
    await writeFile(join(root, MARKER), "")
    // dev/seed.mjs and the app's own scripts call `opencode` for the command line interface.
    await symlink(CLI, join(root, "bin/opencode"))
    await symlink(CLI, join(root, "bin/opencode-cli"))
  } catch (error) {
    await rm(root, { recursive: true, force: true })
    throw error
  }

  /** Once close() has started, nothing new may start in the profile: it would outlive the cleanup. */
  const open = (what) => {
    if (closing) throw new Error(`The profile is closing: cannot ${what}`)
  }
  const profile = {
    root,
    env,
    ports,
    /** Runs a command in the profile and resolves with its output. */
    async exec(command, args = [], options = {}) {
      open(`run ${command}`)
      return run(command, args, { env: { ...env, ...options.env }, cwd: options.cwd ?? root, timeout: options.timeout ?? 120_000, maxBuffer: 64 * 1024 * 1024 })
    },
    /** Starts a long-running command in its own process group, logged to <root>/logs/<name>.log. close() kills it. */
    spawn(name, command, args = [], options = {}) {
      open(`start ${command}`)
      const log = join(root, "logs", `${name}.log`)
      const out = openSync(log, "a")
      const child = spawnChild(command, args, { env: { ...env, ...options.env }, cwd: options.cwd ?? root, detached: true, stdio: ["ignore", out, out] })
      closeSync(out)
      children.add(child)
      child.once("exit", () => children.delete(child))
      return { child, log, stop: () => stopGroup(child) }
    },
    /**
     * Every caller gets the same promise, so a second close waits for the first. With `keep`,
     * everything the profile started is stopped but its folder stays, for inspection.
     */
    close({ keep = false } = {}) {
      closing ??= closeProfile(keep)
      return closing
    },
  }

  async function closeProfile(keep) {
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
    if (keep) {
      if (left.length) throw new Error(`Processes of the profile still running: ${left.join(", ")}`)
      return
    }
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

/** The folders of the user's own OpenCode. Every file and folder in them is stat'ed, never read, before and after a run. */
export const WATCHED = [".config/opencode", ".local/share/opencode", ".local/share/rune-opencode.stable", ".config/ai.opencode.desktop"]

/**
 * What the user's own running OpenCode rewrites by itself while a check runs (seen by comparing full
 * snapshots taken while idle and around npm test and check runs). Paths are relative to the real home: `tree` rules cover the
 * folder and everything under it. A change that matches is still printed as "ignored: <path>"; any other
 * change, including to the four folders themselves, fails the check. No folder is skipped for speed: the
 * whole walk is about 76 000 stat calls and takes a quarter of a second.
 */
export const IGNORED = [
  // `only`: the kinds of change the rule accepts (added, removed, modified); every kind without it.
  // `addedInsideExisting`: an added path is accepted only inside a `<path>/<name>/` folder that
  // was already there before the run; a new `<path>/<name>` fails.
  // `below`: the part of the path under `path` must match it.
  { path: ".local/share/opencode/opencode.db", only: ["modified"], reason: "database of the user's running server" },
  { path: ".local/share/opencode/opencode.db-wal", only: ["modified"], reason: "database of the user's running server" },
  { path: ".local/share/opencode/opencode.db-shm", only: ["modified"], reason: "database of the user's running server" },
  { path: ".local/share/opencode/log", tree: true, only: ["modified"], reason: "log of the user's running server (files it already had)" },
  { path: ".local/share/opencode/shell", tree: true, reason: "output of the shell commands of the user's open sessions" },
  // The user's server saves the long output of a tool in a file of its own and clears the old ones
  // away (seen during a check). Only files of that name; one that was there and changes fails.
  { path: ".local/share/opencode/tool-output", only: ["modified"], reason: "folder of the long tool outputs of the user's open sessions" },
  { path: ".local/share/opencode/tool-output", tree: true, only: ["added", "removed"], below: /^tool_[A-Za-z0-9]+$/, reason: "long tool outputs of the user's open sessions" },
  // The user's server writes new git objects into a project's existing snapshot/<hash>/ whenever
  // one of their sessions works on it (seen during a check). A new snapshot/<hash>/ or a removal fails.
  { path: ".local/share/opencode/snapshot", tree: true, only: ["modified", "added"], addedInsideExisting: true, reason: "git snapshots the user's server takes after each step of a session (in projects it already had)" },
  // While it snapshots a project, the user's server writes a temporary git index next to the
  // snapshot's own index, named after the time, its pid and a random part, and removes it (seen
  // during a check, R17). Only that name, only in snapshot/<hash>/<hash>/: any other removal fails.
  {
    path: ".local/share/opencode/snapshot",
    tree: true,
    only: ["added", "removed"],
    addedInsideExisting: true,
    below: /^[^/]+\/[^/]+\/index\.opencode-\d+-\d+-[A-Za-z0-9]+$/,
    reason: "temporary git index the user's server writes and removes while it snapshots a project",
  },
  { path: ".local/share/rune-opencode.stable/opencode.sqlite", reason: "state database of the user's running app" },
  { path: ".local/share/rune-opencode.stable/opencode.sqlite-wal", reason: "state database of the user's running app" },
  { path: ".local/share/rune-opencode.stable/opencode.sqlite-shm", reason: "state database of the user's running app" },
  ...checkoutRule(),
]

/** When these scripts run from a session worktree inside a watched folder, npm and git write to that checkout. */
function checkoutRule() {
  const checkout = relative(realHome(), fileURLToPath(new URL("../..", import.meta.url))).replace(/\/+$/, "")
  if (!WATCHED.some((dir) => checkout.startsWith(`${dir}/`))) return []
  return [{ path: checkout, tree: true, reason: "the checkout these scripts run from (npm test, build, git)" }]
}

/** The rule that accepts this change of `path`, if any. `before` is the snapshot's entries before the run. */
function ignoredBy(path, what, before) {
  return IGNORED.find((rule) => {
    if (!(path === rule.path || (rule.tree && path.startsWith(`${rule.path}/`)))) return false
    if (rule.only && !rule.only.includes(what)) return false
    if (rule.below && !rule.below.test(path.slice(rule.path.length + 1))) return false
    if (what === "added" && rule.addedInsideExisting) {
      const [name, ...below] = path.slice(rule.path.length + 1).split("/")
      return path !== rule.path && below.length > 0 && before[`${rule.path}/${name}`] !== undefined
    }
    return true
  })
}

function walk(home, rel, out) {
  let stat
  try {
    stat = lstatSync(join(home, rel), { bigint: true })
  } catch {
    return
  }
  out[rel] = `${stat.mtimeNs} ${stat.size} ${stat.mode.toString(8)}`
  if (!stat.isDirectory()) return
  let names = []
  try {
    names = readdirSync(join(home, rel))
  } catch {
    out[rel] += " unreadable"
  }
  for (const name of names) walk(home, `${rel}/${name}`, out)
}

/** Path, mtime, size and mode of every file and folder in the watched folders, relative to the real home. */
export async function snapshotRealHome() {
  const entries = {}
  for (const dir of WATCHED) walk(realHome(), dir, entries)
  return JSON.stringify({ version: 2, entries })
}

/** Every path added, removed or modified since `before`: `changed` fails a check, `ignored` matched IGNORED. */
export function realHomeChanges(before, after) {
  const a = JSON.parse(before).entries
  const b = JSON.parse(after).entries
  if (!a || !b) throw new Error("Snapshots of different versions of profile.mjs")
  const changed = []
  const ignored = []
  for (const path of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (a[path] === b[path]) continue
    const what = a[path] === undefined ? "added" : b[path] === undefined ? "removed" : "modified"
    ;(ignoredBy(path, what, a) ? ignored : changed).push(`${path} (${what})`)
  }
  return { changed: changed.sort(), ignored: ignored.sort() }
}

/** Prints what was ignored and throws when anything else in the real profile changed. */
export async function assertRealHomeUnchanged(before, print = console.log) {
  const { changed, ignored } = realHomeChanges(before, await snapshotRealHome())
  for (const line of ignored) print(`ignored: ${line}`)
  if (changed.length) throw new Error(`The real profile changed:\n${changed.map((line) => `changed: ${line}`).join("\n")}`)
  print(`real profile unchanged (${ignored.length} ignored)`)
}

/** Harness profiles left behind by a run that could not clean up. */
export function leftoverProfiles() {
  try {
    return readdirSync(BASE).filter((name) => name.startsWith(PREFIX)).map((name) => join(BASE, name))
  } catch {
    return []
  }
}
