// Seeds a session in the disposable test profile and prints its id. The days seed also
// prints, after the id, the UTC hour that falls between its two halves; the subagent seed
// prints the parent's id and then the child's.
// Usage, inside a profile of dev/real/profile.mjs:
//   node dev/real/app.mjs exec <profile> -- node dev/seed.mjs <short|long|longcompacted|compacted|attachments|subagent|demo|days>
import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { demo } from "./demo.mjs"
import { ensure } from "./mock-provider.mjs"

const run = promisify(execFile)

/** Refuses to run outside a disposable profile (dev/real/profile.mjs), so it can never write to a real profile. */
export function profile() {
  const home = process.env.HOME ?? ""
  if (!process.env.WAYPOINTS_PROFILE || home !== process.env.WAYPOINTS_PROFILE || !existsSync(join(home, ".waypoints-test-profile")))
    throw new Error("Not inside a Waypoints test profile. Run it through: node dev/real/app.mjs exec <profile> -- node dev/seed.mjs <name>")
  return { home, mockPort: Number(process.env.WAYPOINTS_MOCK_PORT) }
}

export async function api(method, path, body) {
  const args = ["api", method, path]
  if (body !== undefined) args.push("--data", JSON.stringify(body))
  const { stdout } = await run("opencode", args, { maxBuffer: 64 * 1024 * 1024 })
  const text = stdout.trim()
  if (!text) return undefined
  const json = JSON.parse(text)
  if (json && json._tag && /Error/.test(json._tag)) throw new Error(`${method} ${path}: ${text.slice(0, 300)}`)
  return json.data ?? json
}

export async function prompt(sessionID, text, extra = {}) {
  const item = await api("post", `/api/session/${sessionID}/prompt`, { text, ...extra })
  await api("post", `/api/experimental/session/${sessionID}/wait`)
  return item.id
}

const seeds = {
  async short(sessionID) {
    for (let i = 1; i <= 3; i++) await prompt(sessionID, `short ${i}`)
  },
  async long(sessionID) {
    for (let i = 1; i <= 230; i++) await prompt(sessionID, i % 10 === 0 ? `message ${i}, long reply please` : `message ${i}`)
  },
  // 230 messages with a compaction after the 100th.
  async longcompacted(sessionID) {
    for (let i = 1; i <= 230; i++) {
      await prompt(sessionID, i % 10 === 0 ? `message ${i}, long reply please` : `message ${i}`)
      if (i === 100) {
        await api("post", `/api/session/${sessionID}/compact`, {})
        await api("post", `/api/experimental/session/${sessionID}/wait`)
      }
    }
  },
  // A parent session and a subagent's session under it (`parentID`). Each run of the child
  // reports back to the parent as a synthetic message.
  async subagent(sessionID) {
    await prompt(sessionID, "parent 1")
    const child = await api("post", "/api/session", { title: "waypoints · subagent", parentID: sessionID })
    for (let i = 1; i <= 2; i++) await prompt(child.id, `subagent task ${i}`)
    // The child's reports wake the parent: let it finish before the fake provider stops.
    await api("post", `/api/experimental/session/${sessionID}/wait`)
    return child.id
  },
  async compacted(sessionID) {
    for (let i = 1; i <= 6; i++) await prompt(sessionID, `before compaction ${i}`)
    await api("post", `/api/session/${sessionID}/compact`, {})
    await api("post", `/api/experimental/session/${sessionID}/wait`)
    for (let i = 7; i <= 12; i++) await prompt(sessionID, `after compaction ${i}`)
  },
  // The made-up session of the screenshots, with a compaction halfway. WAYPOINTS_DEMO_LANG picks the language.
  async demo(sessionID) {
    const { turns } = demo[process.env.WAYPOINTS_DEMO_LANG] ?? demo.en
    for (const [index, [question]] of turns.entries()) {
      await prompt(sessionID, question)
      if (index === 4) {
        await api("post", `/api/session/${sessionID}/compact`, {})
        await api("post", `/api/experimental/session/${sessionID}/wait`)
      }
    }
  },
  // Two days in one session. The second half starts 3 s after the next whole UTC hour, and the
  // seed says which hour: the app shows two days when its time zone has midnight at that hour.
  async days(sessionID) {
    for (let i = 1; i <= 8; i++) await prompt(sessionID, `first day ${i}`)
    await api("post", `/api/session/${sessionID}/compact`, {})
    await api("post", `/api/experimental/session/${sessionID}/wait`)
    for (let i = 9; i <= 15; i++) await prompt(sessionID, `first day ${i}`)
    // Prompt 15 has been delivered: the hour that comes next is after the whole first half.
    const hour = (Math.floor(Date.now() / 3_600_000) + 1) * 3_600_000
    const ms = hour + 3000 - Date.now()
    console.error(`Waiting ${Math.ceil(ms / 1000)} s, until 3 s after ${new Date(hour).toISOString()}, to send the second half.`)
    await new Promise((resolve) => setTimeout(resolve, ms))
    for (let i = 16; i <= 30; i++) await prompt(sessionID, `second day ${i}`)
    return new Date(hour).getUTCHours()
  },
  async attachments(sessionID) {
    const uri = `data:text/plain;base64,${Buffer.from("an attached note\n").toString("base64")}`
    await prompt(sessionID, "", { files: [{ uri, name: "note.txt" }] })
    await prompt(sessionID, "second message, with text")
  },
}

export async function seed(name) {
  if (!(name in seeds)) throw new Error(`Unknown seed "${name}". Choose one of: ${Object.keys(seeds).join(", ")}`)
  const { home, mockPort } = profile()
  const stop = await ensure(mockPort)
  try {
    const title = name === "demo" ? (demo[process.env.WAYPOINTS_DEMO_LANG] ?? demo.en).title : `waypoints · ${name}`
    const session = await api("post", "/api/session", { title, location: { directory: join(home, "work", "sandbox") } })
    const extra = await seeds[name](session.id)
    return extra === undefined ? session.id : `${session.id} ${extra}`
  } finally {
    await stop()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    console.log(await seed(process.argv[2] ?? ""))
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
