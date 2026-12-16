// Starts OpenCode Desktop with a disposable test profile, next to the real one.
//
// The packaged app deliberately refuses a remote debugging port, so this does not
// drive the window from outside. Real-client checks run inside the window, in a
// dev-only driver plugin that the disposable profile loads; the driver writes its
// result to a file in the profile folder and this script waits for that file.
//
// Usage:  node dev/desktop.mjs <profile folder>     # leaves the app open, prints its pid
import { execFileSync, spawn } from "node:child_process"
import { existsSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

export const APP = process.env.WAYPOINTS_DESKTOP ?? "/opt/OpenCode/ai.opencode"
export const ISOLATION_FAILED = 3
// The window must really be on screen. On Wayland a window the compositor is not drawing
// (minimised, on another workspace, behind a locked screen) gets no animation frames, and
// the app does not scroll to a message until its view is visible again; the driver stops
// with NOT_DRAWN in that case instead of reporting failures that are not the plugin's.
// WAYPOINTS_DESKTOP_ARGS adds switches to the launch, for example to try another display backend.
export const NOT_DRAWN = 4
export const ARGS = (process.env.WAYPOINTS_DESKTOP_ARGS ?? "").split(" ").filter(Boolean)

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The environment of a profile made by dev/profile.sh, read from its env.sh. */
export function profileEnv(folder) {
  if (!existsSync(join(folder, ".waypoints-test-profile"))) throw new Error(`Not a Waypoints test profile: ${folder}`)
  const env = { ...process.env }
  for (const line of readFileSync(join(folder, "env.sh"), "utf8").split("\n")) {
    const match = line.match(/^export ([A-Z_]+)="(.*)"$/)
    if (match) env[match[1]] = match[2]
  }
  return env
}

/** True when a process of the app keeps its browser data inside the profile folder. */
function ownsWindow(folder) {
  const list = execFileSync("ps", ["-eo", "args"], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })
  return list.split("\n").some((line) => line.includes(`--user-data-dir=${folder}/`))
}

/**
 * Launches the app with the profile's environment and resolves once it runs its own window.
 * Rejects with code ISOLATION_FAILED when the process instead hands over to an already
 * running OpenCode Desktop (it exits, or never gets a renderer of its own).
 */
export async function launch(folder, { timeout = 60_000, env: extra = {} } = {}) {
  const env = { ...profileEnv(folder), ...extra }
  const log = openSync(join(folder, "desktop.log"), "a")
  const child = spawn(APP, ARGS, { env, detached: true, stdio: ["ignore", log, log] })
  let exited = false
  child.once("exit", () => (exited = true))
  const deadline = Date.now() + timeout
  while (Date.now() < deadline && !exited) {
    if (ownsWindow(folder)) {
      child.unref()
      writeFileSync(join(folder, "desktop.json"), JSON.stringify({ pid: child.pid }))
      return { pid: child.pid }
    }
    await sleep(250)
  }
  if (!exited) process.kill(-child.pid, "SIGTERM")
  const error = new Error("ISOLATION_FAILED: the app did not open a window of its own for this profile")
  error.code = ISOLATION_FAILED
  throw error
}

/** Waits for a file the driver plugin writes, and returns its parsed JSON. */
export async function waitForResult(folder, name, { timeout = 180_000 } = {}) {
  const file = join(folder, name)
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (existsSync(file)) {
      try {
        return JSON.parse(readFileSync(file, "utf8"))
      } catch {}
    }
    await sleep(500)
  }
  throw new Error(`No result in ${file} after ${timeout / 1000} s`)
}

/** Stops an app started by launch(). */
export async function quit(folder) {
  const file = join(folder, "desktop.json")
  if (!existsSync(file)) return
  const { pid } = JSON.parse(readFileSync(file, "utf8"))
  try {
    process.kill(-pid, "SIGTERM")
  } catch {}
  rmSync(file)
  for (let i = 0; i < 40 && ownsWindow(folder); i++) await sleep(250)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    const { pid } = await launch(process.argv[2] ?? "")
    console.log(pid)
    process.exit(0)
  } catch (error) {
    console.error(error.message)
    process.exit(error.code === ISOLATION_FAILED ? ISOLATION_FAILED : 1)
  }
}
