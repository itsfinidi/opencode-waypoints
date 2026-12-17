// Checks OpenCode Waypoints inside a real OpenCode Desktop window.
//
// It makes a disposable profile that loads this checkout and the driver in dev/check,
// seeds four sessions with a fake model provider, opens OpenCode Desktop next to the
// real one, and prints what the driver found. Screenshots go to /tmp/opencode/waypoints-check.
//
// Usage:  npm run build:plugin && node dev/check.mjs [--keep] [--days] [--via installer|<specifier>]
//
// By default the profile loads this checkout by its path. With --via, Waypoints gets into
// the profile the way a user would put it there, and the same checks run on that copy:
//   --via installer                              node scripts/install.mjs
//   --via github:itsfinidi/opencode-waypoints    opencode plugin add <specifier>
//   --via opencode-waypoints --tarball <file>    the same from a local registry that serves the
//                                                packed archive, before anything is published
//
// With --days it checks the day lines instead, in one session seeded across a whole UTC hour:
// it waits for that hour (up to 60 minutes) and opens the app in the time zone where that
// hour is midnight. Those screenshots go to /tmp/opencode/waypoints-check-days.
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
const days = process.argv.includes("--days")
const out = days ? "/tmp/opencode/waypoints-check-days" : "/tmp/opencode/waypoints-check"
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
const seed = async (name) => {
  const seeding = run("node", [join(here, "seed.mjs"), name], { env })
  // The days seed says how long it is going to wait.
  if (name === "days") seeding.child.stderr.pipe(process.stderr)
  return (await seeding).stdout.trim()
}
// The zone whose midnight is a whole UTC hour. Etc/GMT+N is N hours behind UTC, Etc/GMT-N is N hours ahead.
const zoneOf = (hour) => (hour <= 12 ? `Etc/GMT+${hour}` : `Etc/GMT-${24 - hour}`)
let code = 0
const stop = await ensure(Number(env.WAYPOINTS_MOCK_PORT))
try {
  let input
  if (days) {
    const [id, hour] = (await seed("days")).split(" ")
    input = { days: id, hour: Number(hour), zone: zoneOf(Number(hour)) }
    console.log(`The session of two days is ${id}. Its second day starts at ${hour}:00 UTC: the app runs with TZ=${input.zone}.\n`)
  } else input = { long: await seed("long"), compacted: await seed("compacted"), short: await seed("short"), attachments: await seed("attachments") }
  writeFileSync(join(folder, "check-input.json"), JSON.stringify(input))
  await launch(folder, { env: { ...(registry ? { npm_config_registry: registry.url } : {}), ...(days ? { TZ: input.zone } : {}) } })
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
  if (result.days) console.log(`\nPrompt 15 at ${result.days.prompt15}, prompt 16 at ${result.days.prompt16}. The window says its time zone is ${result.days.window.zone} (${-result.days.window.offset} min from UTC).`)
  if (result.tzIgnored) console.log("TZ_IGNORED: the two halves are on either side of the hour and the strip shows no day line. The app did not take the time zone, so the day lines were not checked.")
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
