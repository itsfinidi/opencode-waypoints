// The check's helper plugin. dev/check.mjs copies this folder into the disposable profile,
// adds cfg.js ({ log, orders }) and loads it next to Waypoints with --plugin-dir. It is never
// part of Waypoints and never runs in a real profile.
//
// It answers orders and reports what the app tells plugins: the routed session, the message
// being read, the props the message slots get, Waypoints' console lines. Each order is a JSON
// file `{ id, name, arg }` in cfg.orders; the answer is a JSON line `{ event: "reply", id, ok,
// value | error }` appended to cfg.log (capability "process"). Ids and roles are logged, never
// message text; the only text is the composer's, which the `composer`, `draft` and `insertProbe`
// orders read back, and it is the made-up text of the profile's sample sessions. `timeText`
// answers a time as the app writes it, never a message.
const plugin = require("@opencode/plugin")
let cfg = {}
try {
  cfg = require("./cfg")
} catch (e) {}

const WAYPOINTS = "opencode-waypoints"

module.exports = plugin.defineWindow((ctx) => {
  const S = (name) => {
    try {
      return ctx.GetService(name)
    } catch (e) {
      return null
    }
  }
  const Process = S("Process")
  const Timeline = S("Timeline")
  const Sessions = S("Sessions")
  const Tabs = S("Tabs")
  const Commands = S("Commands")
  const Console = S("Console")
  const Diagnostics = S("Diagnostics")
  const Layout = S("Layout")
  const Theme = S("Theme")
  const Server = S("Server")
  const t0 = Date.now()
  const queue = []
  let flushing = false

  function flush() {
    if (flushing || !queue.length || !cfg.log) return
    flushing = true
    const chunk = queue.splice(0).join("")
    task.spawn(async () => {
      try {
        await Process.RunAsync({ program: "/bin/sh", args: ["-c", 'cat >> "$0"', cfg.log], stdin: chunk, timeout: 10 })
      } catch (e) {}
      flushing = false
      if (queue.length) task.delay(0.05, flush)
    })
  }
  function log(event, data) {
    queue.push(JSON.stringify({ t: Date.now() - t0, event, ...(data || {}) }) + "\n")
    task.delay(0.05, flush)
  }
  const describe = (e) => String((e && e.stack) || e).slice(0, 400)

  // ---- The engine: the builtins Waypoints' source uses past ES2020.
  const engine = () => ({
    toReversed: typeof Array.prototype.toReversed,
    toSorted: typeof Array.prototype.toSorted,
    at: typeof Array.prototype.at,
    fromEntries: typeof Object.fromEntries,
    intl: typeof Intl,
  })
  log("setup", { contract: ctx.contract, engine: engine() })

  // ---- What the app tells plugins.
  const state = { routed: null, active: null, activeChanges: 0, activeTimes: [] }
  try {
    Sessions.RoutedChanged.Connect((s) => {
      state.routed = (s && s.id) || null
      // What the signal gives, and what Routed() and Get() say at the same moment.
      const now = Sessions.Routed()
      const got = state.routed ? Sessions.Get(state.routed) : null
      log("routed", {
        id: state.routed,
        keys: s ? Object.keys(s).sort() : null,
        server: (s && s.serverId) || null,
        parentId: (s && s.parentId) || null,
        routedNow: now ? { id: now.id, server: now.serverId || null } : null,
        getNow: got ? { id: got.id, server: got.serverId || null } : null,
      })
    })
  } catch (e) {
    log("error", { where: "routed", error: describe(e) })
  }
  try {
    Timeline.ActiveMessageChanged.Connect((id) => {
      state.active = id || null
      state.activeChanges++
      if (state.activeTimes.length < 4000) state.activeTimes.push(Date.now())
    })
  } catch (e) {
    log("error", { where: "active", error: describe(e) })
  }
  // How often Timeline.Changed fires (Waypoints refreshes its list on it), and when.
  const timeline = { changes: 0, times: [] }
  try {
    Timeline.Changed.Connect(() => {
      timeline.changes++
      if (timeline.times.length < 1000) timeline.times.push(Date.now() - t0)
    })
  } catch (e) {
    log("error", { where: "timeline", error: describe(e) })
  }
  // The props each message slot gets, once per message and slot.
  const seen = {}
  const slotProps = (slot) => (view, props) => {
    try {
      const id = props && props.messageId
      const k = slot + ":" + id
      if (!seen[k]) {
        seen[k] = 1
        const keys = props ? Object.keys(props).sort() : []
        log("slot", { slot, messageId: id || null, role: (props && props.role) || null, sessionId: (props && props.sessionId) || null, keys })
      }
    } catch (e) {}
    return null
  }
  try {
    ctx.AddSlot({ id: "footer", at: "session.message.footer", render: slotProps("footer") })
    ctx.AddSlot({ id: "menu", at: "session.message.menu", render: slotProps("menu") })
  } catch (e) {
    log("error", { where: "slots", error: describe(e) })
  }

  // Something of another plugin's right above the composer, where Waypoints hangs its strip (contract 1.22).
  let above = false
  const aboveChanged = ctx.CreateSignal()
  try {
    const ui = require("@opencode/ui")
    ctx.AddSlot({ id: "above", at: "composer.before", render: () => (aboveChanged.Version(), above ? ui.row({ key: "check-above", w: "full", h: 30, fill: "surface-1" }, [ui.text("Another plugin", { size: 12 })]) : null) })
  } catch (e) {
    log("above", { error: describe(e) })
  }

  // Frame pacing: how long each frame took while `seconds` pass (task.wait() resolves on the next frame).
  async function frames(seconds) {
    const gaps = []
    const end = Date.now() + seconds * 1000
    let last = Date.now()
    while (Date.now() < end) {
      await task.wait()
      const now = Date.now()
      gaps.push(now - last)
      last = now
    }
    gaps.sort((a, b) => a - b)
    const at = (q) => gaps[Math.min(gaps.length - 1, Math.floor(q * gaps.length))]
    return { frames: gaps.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: gaps[gaps.length - 1], over33: gaps.filter((g) => g > 33).length, over50: gaps.filter((g) => g > 50).length }
  }

  const orders = {
    ping: () => ({ contract: ctx.contract, plugins: Diagnostics ? Diagnostics.Plugins() : null }),
    engine,
    open: (arg) => Tabs.Open({ sessionId: arg.sessionId, ...(arg.server ? { server: arg.server } : {}) }),
    tabs: () => Tabs.List().map((tab) => ({ id: tab.id, kind: tab.kind, sessionId: tab.sessionId, active: tab.active })),
    closeTab: (arg) => Tabs.Close(arg.tabId),
    scroll: (arg) => Timeline.ScrollToMessage(arg.sessionId, arg.messageId, { highlight: !!arg.highlight }),
    state: () => {
      const routed = Sessions.Routed()
      const turns = Timeline.Turns() || []
      return {
        routed: (routed && routed.id) || null,
        server: (routed && routed.serverId) || null,
        active: Timeline.ActiveMessage() || null,
        activeChanges: state.activeChanges,
        turns: turns.length,
        firstTurn: turns.length ? turns[0].messageId : null,
        lastTurn: turns.length ? turns[turns.length - 1].messageId : null,
        dark: Theme ? Theme.IsDark() : null,
      }
    },
    loaded: (arg) => (Timeline.Turns(arg.sessionId) || []).some((turn) => turn.messageId === arg.messageId),
    activeRate: () => {
      const times = state.activeTimes.splice(0)
      return { changes: times.length, span: times.length > 1 ? times[times.length - 1] - times[0] : 0 }
    },
    /** Timeline.Changed since the last call: how many, and when (ms since the helper started). */
    timelineChanges: () => {
      const value = { changes: timeline.changes, times: timeline.times.splice(0) }
      timeline.changes = 0
      return value
    },
    command: (arg) => Commands.Run(arg.id, arg.input),
    console: (arg) =>
      Console.Lines()
        .filter((line) => !arg.plugin || line.plugin === arg.plugin)
        .map((line) => ({ plugin: line.plugin, level: line.level, message: String(line.message).slice(0, 300), count: line.count })),
    metrics: () => (Diagnostics && Diagnostics.Metrics ? Diagnostics.Metrics(WAYPOINTS) : null),
    perf: () => (Diagnostics && Diagnostics.PerfSummary ? Diagnostics.PerfSummary() : null),
    frames: (arg) => frames(arg.seconds || 5),
    // The engine's local time and the app's own formatting of a moment, for the day lines.
    date: (arg) => {
      const d = new Date(arg.ms)
      const I18n = S("I18n")
      return { offset: d.getTimezoneOffset(), local: [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()], app: I18n ? I18n.Date(arg.ms, "monthDayTime") : null }
    },
    // The time the footer under a reply should show for a question sent at `ms`, worked out apart
    // from Waypoints: the app's own "time" today, day and month another day, the year another year.
    timeText: (arg) => {
      const I18n = S("I18n")
      const d = new Date(arg.ms)
      const now = new Date()
      const style = d.getFullYear() !== now.getFullYear() ? "monthDayYearTime" : d.getMonth() === now.getMonth() && d.getDate() === now.getDate() ? "time" : "monthDayTime"
      return { style, text: I18n ? I18n.Date(arg.ms, style) : null }
    },
    // The composer of the window. Its text is the sample text of the disposable profile's sessions.
    composer: () => {
      const Composer = S("Composer")
      const routed = Sessions.Routed()
      return { text: Composer.Text(), active: Composer.Active(), focused: typeof Composer.Focused === "function" ? Composer.Focused() : null, routed: (routed && routed.id) || null }
    },
    // Whether Text() shows InsertText at once, in the same task, and a frame later. Puts the old text back.
    insertProbe: async (arg) => {
      if (!cfg.orders) throw new Error("no check profile")
      const Composer = S("Composer")
      const before = Composer.Text()
      Composer.InsertText(String(arg.text))
      const same = Composer.Text()
      await task.wait()
      const frame = Composer.Text()
      Composer.SetText(before)
      return { before, same, frame }
    },
    // Writes a draft as a user would have typed it. Only the check's disposable profile loads this plugin.
    // Text() can lag a few frames behind SetText right after a session opens: wait up to 2 s for it.
    draft: async (arg) => {
      if (!cfg.orders) throw new Error("no check profile")
      const Composer = S("Composer")
      const text = String(arg.text)
      Composer.SetText(text)
      const end = Date.now() + 2000
      while (Composer.Text() !== text && Date.now() < end) await task.wait()
      return Composer.Text()
    },
    above: (arg) => {
      above = !!arg.on
      aboveChanged.Fire()
      return above
    },
    // The side panel's width, for the pictures (contract 1.15).
    resizeSide: (arg) => S("Layout").ResizeSide(arg.width),
    focusComposer: () => S("Composer").Focus(),
    settings: () => Layout.OpenSettings(),
    focus: (arg) => Layout.Focus(arg.key),
    get: async (arg) => {
      const r = await Server.RequestAsync("GET", arg.path)
      // The server's error text (no message text: it names the path and the id at most).
      return { ok: r.ok, status: r.status, error: typeof r.error === "string" ? r.error.slice(0, 300) : null }
    },
  }

  async function answer(order) {
    try {
      const fn = orders[order.name]
      if (!fn) throw new Error("unknown order " + order.name)
      const value = await fn(order.arg || {})
      log("reply", { id: order.id, name: order.name, ok: true, value: value === undefined ? null : value })
    } catch (e) {
      log("reply", { id: order.id, name: order.name, ok: false, error: describe(e) })
    }
  }

  // Orders are files: read and removed in one go, so none is read twice or half-written (the check renames them in).
  function poll() {
    if (!cfg.orders) return
    task.spawn(async () => {
      try {
        const r = await Process.RunAsync({
          program: "/bin/sh",
          args: ["-c", 'for f in "$0"/*.json; do [ -e "$f" ] || continue; cat "$f"; echo; rm -f "$f"; done', cfg.orders],
          timeout: 5,
        })
        const text = (r && (r.stdout || r.text)) || ""
        for (const line of String(text).split("\n")) {
          if (!line.trim()) continue
          let order
          try {
            order = JSON.parse(line)
          } catch (e) {
            log("error", { where: "order", error: "unreadable order" })
            continue
          }
          task.spawn(() => answer(order))
        }
      } catch (e) {
        log("error", { where: "poll", error: describe(e) })
      }
      task.delay(0.2, poll)
    })
  }
  task.delay(0.2, poll)
  log("ready", {})
})
