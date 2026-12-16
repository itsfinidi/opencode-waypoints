// Checks OpenCode Waypoints inside a real OpenCode Desktop window.
//
// It makes a disposable profile that loads this checkout and the driver in dev/check,
// seeds four sessions with a fake model provider, opens OpenCode Desktop next to the
// real one, and prints what the driver found. Screenshots go to /tmp/opencode/waypoints-check.
//
// Usage:  npm run build:plugin && node dev/check.mjs [--keep] [--via installer|<specifier>]
//
// By default the profile loads this checkout by its path. With --via, Waypoints gets into
// the profile the way a user would put it there, and the same checks run on that copy:
//   --via installer                              node scripts/install.mjs
//   --via github:itsfinidi/opencode-waypoints    opencode plugin add <specifier>
//   --via opencode-waypoints --tarball <file>    the same from a local registry that serves the
//                                                packed archive, before anything is published
import { execFile, execFileSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { ISOLATION_FAILED, launch, NOT_DRAWN, profileEnv, quit, waitForResult } from "./desktop.mjs"
import { serve } from "./local-registry.mjs"
import { ensure } from "./mock-provider.mjs"

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..")
const keep = process.argv.includes("--keep")
const out = "/tmp/opencode/waypoints-check"
const via = process.argv.includes("--via") ? process.argv[process.argv.indexOf("--via") + 1] : undefined

const plugins = via ? [join(here, "check")] : [repo, join(here, "check")]
const folder = execFileSync("bash", [join(here, "profile.sh"), ...plugins.flatMap((plugin) => ["--plugin", plugin])], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop()
const env = profileEnv(folder)
const tarball = process.argv.includes("--tarball") ? process.argv[process.argv.indexOf("--tarball") + 1] : undefined
// The registry runs in this process, so nothing below may block while npm talks to it.
const registry = tarball ? await serve(tarball) : undefined
if (registry) env.npm_config_registry = registry.url
if (via) {
  const config = join(env.XDG_CONFIG_HOME, "opencode")
  const { stdout: output } =
    via === "installer"
      ? await run(process.execPath, [join(repo, "scripts/install.mjs"), "--yes", "--config-dir", config], { env })
      : await run("opencode", ["plugin", "add", via], { env })
  console.log(output.trim())
  if (registry) console.log(`local registry served: ${registry.requests.join(", ")}`)
  console.log(`plugins in the profile: ${JSON.stringify(JSON.parse(readFileSync(join(config, "opencode.json"), "utf8")).plugins.map((plugin) => (typeof plugin === "string" ? plugin.replace(folder, "<profile>").replace(repo, "<checkout>") : plugin)))}\n`)
}
// Asynchronous on purpose: the mock provider below runs in this process and must keep answering.
const seed = async (name) => (await run("node", [join(here, "seed.mjs"), name], { env })).stdout.trim()
let code = 0
const stop = await ensure(Number(env.WAYPOINTS_MOCK_PORT))
try {
  const input = { long: await seed("long"), compacted: await seed("compacted"), short: await seed("short"), attachments: await seed("attachments") }
  writeFileSync(join(folder, "check-input.json"), JSON.stringify(input))
  await launch(folder, { env: registry ? { npm_config_registry: registry.url } : {} })
  const result = await waitForResult(folder, "check-result.json", { timeout: 420_000 })
  rmSync(out, { recursive: true, force: true })
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, "result.json"), JSON.stringify(result, null, 2))
  if (existsSync(join(folder, "shots"))) for (const file of readdirSync(join(folder, "shots"))) copyFileSync(join(folder, "shots", file), join(out, file))
  if (result.notDrawn) {
    const error = new Error("NOT_DRAWN: the test window is open but the system is not drawing it (locked screen, minimised or on another workspace). Nothing was checked. Unlock the screen, leave the window visible and run it again.")
    error.code = NOT_DRAWN
    throw error
  }
  for (const [name, step] of Object.entries(result.steps)) console.log(`${step.ok ? "ok  " : "FAIL"} ${name}`)
  if (result.fatal) console.log(`FATAL ${result.fatal}`)
  console.log(`\n${result.failed.length ? `${result.failed.length} failed` : "All passed"}. Details: ${join(out, "result.json")}`)
  if (result.failed.length || result.fatal) code = 1
} catch (error) {
  console.error(error.message)
  code = error.code === ISOLATION_FAILED || error.code === NOT_DRAWN ? error.code : 1
} finally {
  await quit(folder)
  await stop()
  await registry?.close()
  if (keep) console.log(`Profile kept: ${folder}`)
  else execFileSync("bash", [join(here, "profile.sh"), "--remove", folder], { stdio: "ignore" })
}
process.exit(code)
