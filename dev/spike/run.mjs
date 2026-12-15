// Runs the first real-client check: new disposable profile with the spike plugin,
// two seeded sessions, OpenCode Desktop, and the result the plugin writes.
// Usage:  node dev/spike/run.mjs [--keep]
import { execFile, execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { ISOLATION_FAILED, launch, profileEnv, quit, waitForResult } from "../desktop.mjs"
import { ensure } from "../mock-provider.mjs"

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..", "..")
const keep = process.argv.includes("--keep")
const out = "/tmp/opencode/waypoints-spike"

const folder = execFileSync("bash", [join(repo, "dev/profile.sh"), "--plugin", here], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop()
const env = profileEnv(folder)
// Asynchronous on purpose: the mock provider below runs in this process and must keep answering.
const seed = async (name) => (await run("node", [join(repo, "dev/seed.mjs"), name], { env })).stdout.trim()
let code = 0
const stop = await ensure(Number(env.WAYPOINTS_MOCK_PORT))
try {
  const input = { long: await seed("long"), compacted: await seed("compacted") }
  writeFileSync(join(folder, "spike-input.json"), JSON.stringify(input))
  await launch(folder)
  const result = await waitForResult(folder, "spike-result.json", { timeout: 240_000 })
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, "result.json"), JSON.stringify(result, null, 2))
  for (const file of readdirSync(join(folder, "shots"))) copyFileSync(join(folder, "shots", file), join(out, file))
  console.log(`Result: ${join(out, "result.json")}  (errors: ${result.errors.join(", ") || "none"}${result.fatal ? `, fatal: ${result.fatal}` : ""})`)
} catch (error) {
  console.error(error.message)
  code = error.code === ISOLATION_FAILED ? ISOLATION_FAILED : 1
} finally {
  await quit(folder)
  await stop()
  if (keep) console.log(`Profile kept: ${folder}`)
  else execFileSync("bash", [join(repo, "dev/profile.sh"), "--remove", folder], { stdio: "ignore" })
}
process.exit(code)
