// Takes the screenshots of the guides: the made-up session of dev/demo.mjs in a real
// OpenCode Desktop window with a disposable profile, once per language.
//
// Usage:  npm run build:plugin && node dev/screenshots.mjs [en] [es]
import { execFile, execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { launch, profileEnv, quit, waitForResult } from "./desktop.mjs"
import { ensure } from "./mock-provider.mjs"

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url))
const repo = join(here, "..")
const locales = { en: "en_US.UTF-8", es: "es_ES.UTF-8" }
const wanted = process.argv.slice(2).filter((name) => name in locales)
mkdirSync(join(repo, "docs/screenshots"), { recursive: true })

for (const language of wanted.length ? wanted : Object.keys(locales)) {
  const folder = execFileSync("bash", [join(here, "profile.sh"), "--plugin", repo, "--plugin", join(here, "check")], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").pop()
  const env = { ...profileEnv(folder), WAYPOINTS_DEMO_LANG: language }
  const stop = await ensure(Number(env.WAYPOINTS_MOCK_PORT))
  try {
    const demo = (await run("node", [join(here, "seed.mjs"), "demo"], { env })).stdout.trim()
    writeFileSync(join(folder, "check-input.json"), JSON.stringify({ demo }))
    // The app follows the system language.
    await launch(folder, { env: { LANG: locales[language], LANGUAGE: language, LC_ALL: locales[language] } })
    const result = await waitForResult(folder, "check-result.json", { timeout: 120_000 })
    if (result.notDrawn) throw new Error("The test window is not being drawn (locked screen, minimised or on another workspace). Unlock the screen and run it again.")
    const step = result.steps.screenshot
    if (!step?.ok) throw new Error(`The ${language} screenshot was not taken: ${JSON.stringify(step ?? result.fatal)}`)
    copyFileSync(join(folder, "shots/readme.png"), join(repo, "docs/screenshots", `${language}.png`))
    console.log(`docs/screenshots/${language}.png (app language: ${step.locale})`)
  } finally {
    await quit(folder)
    await stop()
    execFileSync("bash", [join(here, "profile.sh"), "--remove", folder], { stdio: "ignore" })
  }
}
