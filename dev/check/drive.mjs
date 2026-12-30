// What dev/check.mjs drives the app with: the app's inspect socket (its element tree, actions
// and input) and the helper plugin (orders answered from inside the app).
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { createConnection } from "node:net"
import { join } from "node:path"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * A JSON-RPC 2.0 client for `--inspect-socket` (protocol "rune-inspect"): one request at a
 * time, one JSON line each way.
 */
export async function connectInspector(path, { timeout = 60_000 } = {}) {
  for (let waited = 0; !existsSync(path); waited += 200) {
    if (waited > timeout) throw new Error(`No inspect socket at ${path}`)
    await sleep(200)
  }
  const socket = createConnection(path)
  await new Promise((resolve, reject) => {
    socket.once("connect", resolve)
    socket.once("error", reject)
  })
  let buffer = ""
  const waiting = new Map()
  let next = 1
  socket.setEncoding("utf8")
  socket.on("data", (chunk) => {
    buffer += chunk
    for (let end = buffer.indexOf("\n"); end >= 0; end = buffer.indexOf("\n")) {
      const line = buffer.slice(0, end)
      buffer = buffer.slice(end + 1)
      if (!line.trim()) continue
      const message = JSON.parse(line)
      const done = waiting.get(message.id)
      if (!done) continue
      waiting.delete(message.id)
      done(message)
    }
  })
  socket.on("error", () => {})
  let chain = Promise.resolve()
  async function call(method, params = {}) {
    const id = next++
    const reply = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id)
        reject(new Error(`inspect ${method}: no answer`))
      }, 30_000)
      waiting.set(id, (message) => {
        clearTimeout(timer)
        resolve(message)
      })
    })
    socket.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n")
    const message = await reply
    if (message.error) {
      const error = new Error(`inspect ${method}: ${message.error.message}`)
      error.code = message.error.code
      throw error
    }
    return message.result
  }
  const inspector = {
    /** Calls are queued: the socket answers one at a time. */
    call: (method, params) => (chain = chain.then(() => call(method, params), () => call(method, params))),
    /** Every element of the window, with path, key, role, rect [x, y, w, h], text, help, fill, focus. */
    async elements() {
      const result = await inspector.call("tree", {})
      return result.tree.elements
    },
    async revision() {
      return (await inspector.call("windows", {})).windows[0]?.revision ?? 0
    },
    /**
     * click, focus, contextMenu, scrollIntoView… on the element with `key` (unique key). The app
     * refuses an action while its tree has changes not drawn yet: wait a frame and try again.
     */
    async action(key, action) {
      for (let attempt = 0; ; attempt++) {
        try {
          return await inspector.call("action", { revision: await inspector.revision(), key, action })
        } catch (error) {
          if (attempt >= 20 || !/stale tree revision/.test(error.message)) throw error
          await sleep(100)
        }
      }
    },
    input: (events) => inspector.call("input", { events }),
    key: (name) => inspector.call("input", { event: { type: "key", name } }),
    scheme: (scheme) => inspector.call("window.appearance", { scheme }),
    snap: (path) => inspector.call("snap", { path }),
    close: () => socket.destroy(),
  }
  return inspector
}

// ---- Reading what Waypoints drew, from the element tree. The app names a plugin's slot node
// `js:<plugin>:slot:<slot>:<id>`; Waypoints' own keys are those of src/view/strip.ts.

/** The two slots the strip can be in: at the window's edge, or in the session's header. */
export const STRIPS = { edge: "js:opencode-waypoints:slot:window.right:strip", header: "js:opencode-waypoints:slot:session.header:" }
export const FOOTER = "js:opencode-waypoints:slot:session.message.footer:answer:"
export const MENU_NUMBER = "js:opencode-waypoints:slot:session.message.menu:number:"

const parentOf = (path) => path.slice(0, path.lastIndexOf("/"))
const below = (elements, element) => elements.filter((each) => each.path.startsWith(`${element.path}/`))
/** The rects of two elements overlap (by more than half a point). */
export const overlap = (a, b) => a[0] < b[0] + b[2] - 0.5 && b[0] < a[0] + a[2] - 0.5 && a[1] < b[1] + b[3] - 0.5 && b[1] < a[1] + a[3] - 0.5

/** The app's own texts that some entry of the strip `s` covers. The header is opaque: what scrolls behind it is not seen. */
export function textsUnder(elements, s) {
  const ink = (each) => each.inkBounds ?? each.rect
  return elements.filter((each) => typeof each.text === "string" && each.text.trim() && !each.path.includes("js:opencode-waypoints:") && (s.place !== "header" || each.path.includes("/session-header/")) && (each.opacity ?? 1) > 0 && s.entries.some((entry) => overlap(ink(each), entry.rect)))
}

/**
 * The strip as drawn: where it is (`place`; `places` when it is drawn more than once), its column
 * (as long as its squares in the header, as high as the window at its edge), `↩`, `★` and the list's entries in order. A square's
 * number is its own text; a gap's range comes from its label ("Show messages 2 to 220").
 */
export function readStrip(elements) {
  const lists = elements.filter((each) => each.key === "list" && each.role === "list")
  const places = Object.keys(STRIPS).filter((place) => lists.some((each) => each.path.includes(STRIPS[place])))
  const place = places[0]
  const mine = place ? elements.filter((each) => each.path.includes(STRIPS[place])) : []
  const drawnIn = lists.find((each) => place && each.path.includes(STRIPS[place]))
  // In the header the strip is what holds its list: beside the controls, or hung in the middle.
  const column = place === "header" ? mine.find((each) => each.path === parentOf(drawnIn.path)) : mine.find((each) => (each.key ?? "").startsWith(STRIPS[place]))
  const list = mine.find((each) => each.key === "list" && each.role === "list")
  if (!column || !list) return { drawn: false, places, column: column?.rect, entries: [], squares: [] }
  const entries = mine
    .filter((each) => parentOf(each.path) === list.path)
    .map((each) => {
      const inside = below(mine, each)
      const text = inside.find((child) => typeof child.text === "string")?.text
      const key = each.key ?? ""
      const kind = key.startsWith("sq:") ? (text === undefined ? "pending" : "square") : key.startsWith("gap:") ? "gap" : key.startsWith("day:") ? "day" : key.startsWith("cmp:") ? "compaction" : "other"
      const range = kind === "gap" ? /(\d+)(?:\D+(\d+))?/.exec(each.label ?? "") : null
      return {
        kind,
        key,
        id: kind === "square" || kind === "pending" ? key.slice(3) : undefined,
        number: kind === "square" ? Number(text) : undefined,
        from: range ? Number(range[1]) : undefined,
        to: range ? Number(range[2] ?? range[1]) : undefined,
        rect: each.rect,
        // Gaps and lines say in their label what they show under the pointer.
        help: each.help ?? (["gap", "day", "compaction"].includes(kind) ? each.label : undefined),
        label: each.label,
        fill: each.fill,
        border: each.borderColor,
        ink: inside.find((child) => typeof child.text === "string")?.color,
        // Where the number's own ink is, to see it stays inside its square.
        glyphs: inside.find((child) => typeof child.text === "string")?.inkBounds,
        selected: each.itemSelected === true,
        focused: each.focused === true,
        loopPhase: each.loopPhase,
        opacity: each.opacity,
        // What a gap or a line draws inside: mark dots (3 pt), day lines (1 pt dots across a column, two of 2 pt in the header), compaction bars (2 pt thick).
        dots: inside.filter((child) => child.rect[2] === 3 && child.rect[3] === 3).map((child) => child.fill),
        dotted: inside.filter((child) => (child.rect[2] === 1 && child.rect[3] === 1) || (kind === "day" && child.rect[2] === 2 && child.rect[3] === 2)).length,
        bars: inside.filter((child) => below(inside, child).length === 0 && ((child.rect[3] === 2 && child.rect[2] > 3) || (child.rect[2] === 2 && child.rect[3] > 3))).length,
      }
    })
    .sort((a, b) => (place === "header" ? a.rect[0] - b.rect[0] : a.rect[1] - b.rect[1]))
  const button = (name) => {
    const on = mine.find((each) => each.key === `${name}:on`)
    return on ? { on: true, rect: on.rect, help: on.help, border: on.borderColor } : { on: false }
  }
  return { drawn: true, place, places, column: column.rect, list: list.rect, entries, squares: entries.filter((entry) => entry.kind === "square"), back: button("back"), star: button("star") }
}

/** The "↑ #n" texts under replies: the reply's id (from the slot's key) and the number shown. */
export function readFooters(elements) {
  return elements
    .filter((each) => (each.key ?? "").startsWith(FOOTER))
    .map((each) => {
      const [sessionId, messageId] = each.key.slice(FOOTER.length).split(":")
      return { sessionId, messageId, text: each.text, number: Number(/#(\d+)/.exec(each.text ?? "")?.[1]), rect: each.rect }
    })
}

/** The open popup menu's rows: key, label, disabled; plus Waypoints' "Message #n" slot row. */
export function readMenu(elements) {
  const menu = elements.find((each) => each.key === "popup-menu")
  if (!menu) return undefined
  const rows = elements
    .filter((each) => each.path.startsWith(`${menu.path}/`) && each.role === "menuitem")
    .map((each) => ({ key: each.key, label: each.label, disabled: each.disabled === true, opacity: each.opacity }))
  const number = elements.find((each) => each.path.startsWith(`${menu.path}/`) && (each.key ?? "").startsWith(MENU_NUMBER))
  return { rect: menu.rect, rows, number: number ? { text: number.text, rect: number.rect } : undefined }
}

/** The helper plugin's side: orders go in as files, answers come back as JSON lines in its log. */
export function helperChannel(root) {
  const dir = join(root, "check-helper")
  const orders = join(dir, "orders")
  const log = join(dir, "log.jsonl")
  mkdirSync(orders, { recursive: true })
  if (!existsSync(log)) writeFileSync(log, "")
  let id = 0
  const lines = () =>
    readFileSync(log, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line)
        } catch {
          return {}
        }
      })
  return {
    dir,
    log,
    cfg: { log, orders },
    lines,
    events: (name) => lines().filter((line) => line.event === name),
    mark: (text) => appendFileSync(join(dir, "marks.log"), `${new Date().toISOString()} ${text}\n`),
    /** Sends an order and waits for its answer. Throws when the helper answers with an error or not at all. */
    async order(name, arg = {}, { timeout = 20_000 } = {}) {
      const order = { id: `${process.pid}-${++id}`, name, arg }
      const tmp = join(dir, `.order-${order.id}`)
      writeFileSync(tmp, JSON.stringify(order))
      renameSync(tmp, join(orders, `${order.id}.json`))
      for (let waited = 0; waited < timeout; waited += 100) {
        const reply = lines().find((line) => line.event === "reply" && line.id === order.id)
        if (reply) {
          if (!reply.ok) throw new Error(`helper ${name}: ${reply.error}`)
          return reply.value
        }
        await sleep(100)
      }
      throw new Error(`helper ${name}: no answer in ${timeout / 1000} s`)
    },
    async ready(timeout = 90_000) {
      for (let waited = 0; waited < timeout; waited += 250) {
        if (lines().some((line) => line.event === "ready")) return lines().find((line) => line.event === "setup")
        await sleep(250)
      }
      throw new Error("The helper plugin did not start")
    },
  }
}
