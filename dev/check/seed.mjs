// The sample sessions of the checks in the real app (dev/check.mjs for Desktop, dev/check-tui.mjs
// for the terminal), seeded through the profile's own server with the fake model provider.
// `seed(api, profile, { names, big })` seeds them in parallel and returns their ids by name.
import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { demo } from "../demo.mjs"
import { CLI } from "../real/profile.mjs"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** What dev/check.mjs seeds when it names nothing. */
export const DESKTOP_SEEDS = ["short", "long", "compacted", "attachments", "subagent", "days"]

/**
 * Seeds the sessions `names` (default: Desktop's) and, with `big`, a session of 3000 messages.
 * Returns `{ <name>: sessionID }`; `subagent` gives `parent` and `child`, `days` also `split`
 * (the minute, in ms, where its second day starts).
 */
export async function seed(api, profile, { names = DESKTOP_SEEDS, big = false } = {}) {
  const sandbox = join(profile.root, "work", "sandbox")
  const create = (title, extra = {}) => api.post("/api/session", { title, location: { directory: sandbox }, ...extra })
  const prompt = async (id, text, extra = {}) => {
    const item = await api.post(`/api/session/${id}/prompt`, { text, ...extra })
    await api.post(`/api/experimental/session/${id}/wait`)
    return item.id
  }
  const compact = async (id) => {
    await api.post(`/api/session/${id}/compact`, {})
    await api.post(`/api/experimental/session/${id}/wait`)
  }
  const many = async (id, from, to, text) => {
    for (let i = from; i <= to; i++) await prompt(id, text(i))
  }
  const timed = async (name, fn) => {
    const started = Date.now()
    const value = await fn()
    console.log(`seeded ${name} in ${((Date.now() - started) / 1000).toFixed(1)} s`)
    return value
  }
  const sessions = {}
  const seeds = {
    short: () =>
      timed("short (3)", async () => {
        sessions.short = (await create("waypoints · short")).id
        await many(sessions.short, 1, 3, (i) => `short ${i}`)
      }),
    long: () =>
      timed("long (230)", async () => {
        sessions.long = (await create("waypoints · long")).id
        await many(sessions.long, 1, 230, (i) => (i % 10 === 0 ? `message ${i}, long reply please` : `message ${i}`))
      }),
    compacted: () =>
      timed("compacted (12, compaction after 6)", async () => {
        sessions.compacted = (await create("waypoints · compacted")).id
        await many(sessions.compacted, 1, 6, (i) => `before compaction ${i}`)
        await compact(sessions.compacted)
        await many(sessions.compacted, 7, 12, (i) => `after compaction ${i}`)
      }),
    thirty: () =>
      timed("thirty (30, compaction after 15)", async () => {
        sessions.thirty = (await create("waypoints · thirty")).id
        await many(sessions.thirty, 1, 15, (i) => `thirty ${i}`)
        await compact(sessions.thirty)
        await many(sessions.thirty, 16, 30, (i) => `thirty ${i}`)
      }),
    // dev/demo.mjs's English sample: replies in markdown (inline code, lists), and a compaction
    // after 5 whose summary is the fake provider's long one. The terminal lays these out after its
    // store has the pages, unlike the one-line replies above (T15).
    markdown: () =>
      timed("markdown (10, compaction after 5)", async () => {
        sessions.markdown = (await create(demo.en.title)).id
        for (const [index, [question]] of demo.en.turns.entries()) {
          await prompt(sessions.markdown, question)
          if (index === 4) await compact(sessions.markdown)
        }
      }),
    pending: () =>
      timed("pending (5)", async () => {
        sessions.pending = (await create("waypoints · pending")).id
        await many(sessions.pending, 1, 5, (i) => `pending ${i}`)
      }),
    attachments: () =>
      timed("attachments (2, the first attachment only)", async () => {
        sessions.attachments = (await create("waypoints · attachments")).id
        const uri = `data:text/plain;base64,${Buffer.from("an attached note\n").toString("base64")}`
        await prompt(sessions.attachments, "", { files: [{ uri, name: "note.txt" }] })
        await prompt(sessions.attachments, "second message, with text")
      }),
    subagent: () =>
      timed("subagent (a parent and its child)", async () => {
        sessions.parent = (await create("waypoints · parent")).id
        await prompt(sessions.parent, "parent 1")
        await prompt(sessions.parent, "parent 2")
        sessions.child = (await api.post("/api/session", { title: "waypoints · subagent", parentID: sessions.parent })).id
        for (let i = 1; i <= 2; i++) await prompt(sessions.child, `subagent task ${i}`)
        await api.post(`/api/experimental/session/${sessions.parent}/wait`)
      }),
    // Two days: the second half starts 3 s after the next whole minute, and the app runs in a time
    // zone whose midnight is that minute (POSIX TZ with minutes, which the app and its engine honour).
    days: () =>
      timed("days (30, the day changes between 15 and 16)", async () => {
        sessions.days = (await create("waypoints · days")).id
        await many(sessions.days, 1, 8, (i) => `first day ${i}`)
        await compact(sessions.days)
        await many(sessions.days, 9, 15, (i) => `first day ${i}`)
        const split = (Math.floor(Date.now() / 60_000) + 1) * 60_000
        await sleep(split + 3000 - Date.now())
        await many(sessions.days, 16, 30, (i) => `second day ${i}`)
        sessions.split = split
      }),
    // The same two days without a time zone, for the terminal: its engine (Bun) takes only IANA
    // names in TZ, so a minute-based zone is not honoured there. Seeded at once, then the first
    // half (1–15 and the compaction after 8) is moved one day back: exported, deleted and imported
    // again with the same ids, through the profile's own command line interface.
    yesterday: () =>
      timed("yesterday (30, 1–15 one day before 16–30)", async () => {
        const id = (sessions.yesterday = (await create("waypoints · yesterday")).id)
        await many(id, 1, 8, (i) => `first day ${i}`)
        await compact(id)
        await many(id, 9, 30, (i) => (i <= 15 ? `first day ${i}` : `second day ${i}`))
        const { stdout } = await profile.exec(CLI, ["session", "export", id], { timeout: 120_000 })
        const data = JSON.parse(stdout)
        const cut = data.messages.findIndex((message) => message.type === "user" && message.text === "second day 16")
        if (cut < 0) throw new Error("yesterday: message 16 is not in the export")
        const DAY = 86_400_000
        for (const message of data.messages.slice(0, cut)) for (const key of Object.keys(message.time ?? {})) if (typeof message.time[key] === "number") message.time[key] -= DAY
        data.info.time.created -= DAY
        const file = join(profile.root, "yesterday.json")
        writeFileSync(file, JSON.stringify(data))
        await api.del(`/api/session/${id}`)
        await profile.exec(CLI, ["session", "import", "--directory", sandbox, file], { timeout: 120_000 })
      }),
    big: () =>
      timed("big (3000)", async () => {
        sessions.big = (await create("waypoints · big")).id
        await many(sessions.big, 1, 3000, (i) => `big ${i}`)
      }),
  }
  const wanted = [...names, ...(big && !names.includes("big") ? ["big"] : [])]
  for (const name of wanted) if (!(name in seeds)) throw new Error(`Unknown seed "${name}"`)
  await Promise.all(wanted.map((name) => seeds[name]()))
  return sessions
}

/** A POSIX TZ whose local midnight is the minute `ms` falls on: "<WPT>-05:37" is UTC+05:37. */
export function midnightAt(ms) {
  const minuteOfDay = Math.floor((ms % 86_400_000) / 60_000)
  let offset = (1440 - minuteOfDay) % 1440
  if (offset > 840) offset -= 1440
  const abs = Math.abs(offset)
  const hhmm = `${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`
  return `<WPT>${offset >= 0 ? "-" : "+"}${hhmm}`
}
