"use strict"
// Throwaway: the first real-client check of the hooks Waypoints needs (plan task 2).
// It runs only inside a disposable profile made by dev/profile.sh: the main-process
// part refuses to do anything unless WAYPOINTS_PROFILE points at a marked folder.
const { Plugin, Ipc, Slot, Style } = require("@opencode/plugin/gui")
const { Schema } = require("effect")

const Report = Ipc.define({
  id: "waypoints-spike.report",
  methods: {
    input: { output: Schema.String },
    write: { input: Schema.String },
    phase: { input: Schema.String },
    shot: { input: Schema.String },
  },
})

function main(ctx) {
  const fs = require("node:fs")
  const path = require("node:path")
  const folder = process.env.WAYPOINTS_PROFILE
  if (!folder || !fs.existsSync(path.join(folder, ".waypoints-test-profile"))) return
  fs.mkdirSync(path.join(folder, "shots"), { recursive: true })
  ctx.provide(Report, {
    input: () => {
      const input = JSON.parse(fs.readFileSync(path.join(folder, "spike-input.json"), "utf8"))
      const phase = path.join(folder, "spike-phase.json")
      return JSON.stringify({ ...input, phase: fs.existsSync(phase) ? JSON.parse(fs.readFileSync(phase, "utf8")) : null })
    },
    phase: (json) => fs.writeFileSync(path.join(folder, "spike-phase.json"), json),
    write: (json) => {
      fs.writeFileSync(path.join(folder, "spike-progress.json"), json)
      if (JSON.parse(json).done) fs.writeFileSync(path.join(folder, "spike-result.json"), json)
    },
    shot: async (name) => {
      const window = ctx.windows.list()[0]
      if (!window) return
      const image = await window.webContents.capturePage()
      fs.writeFileSync(path.join(folder, "shots", `${name}.png`), image.toPNG())
    },
  })
}

function setup(ctx) {
  const report = ctx.main(Report)
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const frames = (count = 2) => new Promise((resolve) => { const tick = () => (--count <= 0 ? resolve() : requestAnimationFrame(tick)); requestAnimationFrame(tick) })
  const until = async (probe, ms = 8000, step = 50) => {
    const start = performance.now()
    for (;;) {
      let value
      try { value = probe() } catch {}
      if (value) return { value, ms: Math.round(performance.now() - start) }
      if (performance.now() - start > ms) return { value: undefined, ms: Math.round(performance.now() - start) }
      await wait(step)
    }
  }
  const rect = (element) => {
    if (!element) return null
    const r = element.getBoundingClientRect()
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }
  }
  const describe = (element) => {
    if (!element) return null
    const data = [...element.attributes].filter((a) => a.name.startsWith("data-") || a.name === "id").map((a) => `${a.name}=${a.value.slice(0, 40)}`)
    return `${element.tagName.toLowerCase()}${element.className && typeof element.className === "string" ? "." + element.className.split(/\s+/).slice(0, 3).join(".") : ""}[${data.join(" ")}]`
  }
  const chain = (element, stop) => {
    const out = []
    for (let node = element; node && node !== stop && out.length < 40; node = node.parentElement) out.push(describe(node))
    return out
  }

  let anchor
  const slotInputs = []
  ctx.add(Slot, {
    at: "session.header",
    order: 100,
    render: (input) => {
      anchor = document.createElement("span")
      anchor.hidden = true
      anchor.className = "wp-spike-anchor"
      slotInputs.push({ keys: Object.keys(input), active: input.active, compact: input.compact })
      return anchor
    },
  })

  const SCROLL = '[data-slot="session-timeline-scroll"]'
  const timeline = () => {
    const root = document.querySelector(SCROLL)
    if (!root) return undefined
    const viewport = root.querySelector(".scroll-view__viewport") || root.querySelector("[data-scrollable]")
    const visible = document.querySelector('[data-slot="session-timeline-visible"]')
    return viewport ? { root, viewport, visible } : undefined
  }
  const rowOf = (id) => document.getElementById(`message-${id}`)
  const inViewport = (element) => {
    const t = timeline()
    if (!element || !t) return false
    const v = t.viewport.getBoundingClientRect(), r = element.getBoundingClientRect()
    return r.bottom > v.top && r.top < v.bottom
  }
  const titleHeight = () => document.querySelector("[data-session-title]")?.offsetHeight ?? 0
  const inView = () => {
    const t = timeline()
    if (!t) return undefined
    const v = t.viewport
    if (v.scrollHeight - v.scrollTop - v.clientHeight < 12) return "end"
    const line = v.getBoundingClientRect().top + titleHeight() + 100
    let best, distance = Infinity
    for (const row of v.querySelectorAll("[data-timeline-row][data-message-id]")) {
      const r = row.getBoundingClientRect()
      if (r.top <= line && r.bottom >= line) return row.dataset.messageId
      const d = Math.min(Math.abs(r.top - line), Math.abs(r.bottom - line))
      if (d < distance) { distance = d; best = row.dataset.messageId }
    }
    return best
  }
  const jumpLink = (id, bareFirst) => {
    const go = (href) => {
      const a = document.createElement("a")
      a.href = href
      a.setAttribute("replace", "")
      a.setAttribute("noscroll", "")
      a.style.display = "none"
      document.body.append(a)
      a.click()
      a.remove()
    }
    const path = ctx.router.path()
    if (bareFirst) go(path)
    return bareFirst ? wait(40).then(() => go(`${path}#message-${id}`)) : (go(`${path}#message-${id}`), Promise.resolve())
  }
  const arrive = (id, ms = 8000) => until(() => { const row = rowOf(id); return row && inViewport(row) ? true : undefined }, ms)

  const result = { started: new Date().toISOString(), steps: {}, errors: [] }
  const save = (done) => report.write(JSON.stringify({ ...result, done: !!done }))
  const step = async (name, fn) => {
    try {
      result.steps[name] = await fn()
    } catch (error) {
      result.steps[name] = { error: String(error && error.stack ? error.stack : error).slice(0, 600) }
      result.errors.push(name)
    }
    await save(false)
  }

  async function openSession(id) {
    const server = ctx.servers.list()[0]
    ctx.tabs.open({ server, id }, { focus: true })
    const opened = await until(() => (ctx.sessions.current()?.id === id ? true : undefined), 20000)
    const mounted = await until(() => timeline() && timeline().viewport.querySelector("[data-timeline-row]"), 20000)
    await wait(1500)
    return { openedMs: opened.ms, mountedMs: mounted.ms }
  }
  async function allUsers(session) {
    const all = []
    let cursor, pages = 0
    do {
      const page = await session.server.client.message.list(cursor ? { sessionID: session.id, type: "user", limit: 200, cursor } : { sessionID: session.id, type: "user", limit: 200 })
      pages++
      all.push(...page.data)
      cursor = page.data.length ? page.cursor?.next ?? undefined : undefined
    } while (cursor && pages < 10)
    return all.reverse()
  }
  const settingsKey = () => Object.keys(localStorage).find((key) => (localStorage.getItem(key) ?? "").includes("timelineWidth"))

  async function run() {
    const input = JSON.parse(await report.input())
    await wait(2500)

    // The same checks for either timeline implementation.
    async function core(tag, number) {
      let session, data, sid, users
      await step(tag + "open", async () => {
        const opened = await openSession(input.long)
        session = ctx.sessions.current(); sid = session.id; data = session.server.data
        users = await allUsers(session)
        const t = timeline()
        const rows = [...t.viewport.querySelectorAll("[data-timeline-row]")]
        const user = rows.filter((row) => row.dataset.timelineRow === "UserMessage").at(-1)
        return { ...opened, users: users.length, tags: [...new Set(rows.map((row) => row.dataset.timelineRow))], userRowIs: describe(user), userRow: rect(user), bubble: rect(user?.querySelector('[data-component="user-message"]')), viewportIs: describe(t.viewport), visibleIs: describe(t.visible), rowChain: chain(user, t.root).slice(0, 6), rootIs: describe(t.root) }
      })
      const id = users[number - 1].id
      const state = () => { const v = timeline().viewport; return { live: data.session.message.list(sid).length, more: data.session.message.more(sid), inView: inView(), remaining: Math.round(v.scrollHeight - v.scrollTop - v.clientHeight) } }
      await step(tag + "preloadPaged", async () => {
        const before = state()
        const start = performance.now()
        let pages = 0
        while (!data.session.message.get(sid, id) && data.session.message.more(sid) && pages < 80) { await data.session.message.loadMore(sid); pages++ }
        const loadMs = Math.round(performance.now() - start)
        await frames(3)
        const loaded = state()
        await jumpLink(id)
        const arrived = await arrive(id, 10000)
        await wait(700)
        const row = rowOf(id)
        return { before, pages, loadMs, loaded, arrived: !!arrived.value, arriveMs: arrived.ms, inView: inView() === id ? "target" : inView(), rowTop: row ? Math.round(row.getBoundingClientRect().top - timeline().viewport.getBoundingClientRect().top) : null, titleHeight: titleHeight() }
      })
      await step(tag + "rejumpSame", async () => {
        const v = timeline().viewport
        v.scrollTop = v.scrollTop + 2500
        await wait(700)
        const moved = { visible: inViewport(rowOf(id)) }
        await jumpLink(id)
        const plain = await arrive(id, 3000)
        let bare
        if (!plain.value) { await jumpLink(id, true); bare = await arrive(id, 6000) }
        await wait(500)
        return { moved, plain: { arrived: !!plain.value, ms: plain.ms }, bareFirst: bare ? { arrived: !!bare.value, ms: bare.ms } : "not needed", inView: inView() === id ? "target" : inView() }
      })
      await step(tag + "numberCSS", async () => {
        const row = rowOf(id)
        const before = { h: row.getBoundingClientRect().height, content: getComputedStyle(row, "::before").content, position: getComputedStyle(row).position }
        ctx.add(Style, `[id="message-${id}"]{position:relative}[id="message-${id}"]::before{content:"${number}";position:absolute;left:0;top:0;font:600 11px/16px sans-serif;min-width:16px;height:16px;padding:0 3px;border-radius:4px;background:#d33;color:#fff;text-align:center;box-sizing:border-box;pointer-events:none}`)
        await frames(3)
        return { before, after: { h: row.getBoundingClientRect().height, content: getComputedStyle(row, "::before").content } }
      })
      await step(tag + "steps", async () => {
        const returns = []
        for (let i = 0; i < 3; i++) { returns.push(ctx.commands.run("message.next")); await wait(350) }
        await wait(600)
        const first = [...timeline().viewport.querySelectorAll("[data-timeline-key] [data-timeline-row]:not([data-timeline-row=TurnGap])")].find((row) => row.getBoundingClientRect().bottom > timeline().viewport.getBoundingClientRect().top + titleHeight() + 8)
        return { returns, landedNumber: users.findIndex((message) => message.id === first?.dataset.messageId) + 1, expected: number + 3, firstRowTag: first?.dataset.timelineRow }
      })
      await step(tag + "position", async () => {
        const v = timeline().viewport
        v.scrollTop = v.scrollTop + 500
        await wait(800)
        const top = v.getBoundingClientRect().top + titleHeight()
        const first = [...v.querySelectorAll("[data-timeline-key] [data-timeline-row]:not([data-timeline-row=TurnGap])")].find((row) => row.getBoundingClientRect().bottom > top + 8)
        const saved = { key: first.closest("[data-timeline-key]").dataset.timelineKey, turn: first.dataset.messageId, offset: first.getBoundingClientRect().top - top }
        await jumpLink(users[1].id)
        const away = await arrive(users[1].id, 10000)
        await wait(700)
        await jumpLink(saved.turn)
        const back = await arrive(saved.turn, 10000)
        await wait(700)
        const v2 = timeline().viewport
        const find = () => v2.querySelector(`[data-timeline-key="${CSS.escape(saved.key)}"] [data-timeline-row]`)
        const target = find()
        let offsetNow = null
        if (target) {
          v2.scrollTop = v2.scrollTop + (target.getBoundingClientRect().top - (v2.getBoundingClientRect().top + titleHeight()) - saved.offset)
          await wait(900)
          const now = find()
          offsetNow = now ? Math.round(now.getBoundingClientRect().top - (v2.getBoundingClientRect().top + titleHeight())) : null
        }
        return { away: !!away.value, back: !!back.value, targetMounted: !!target, offsetSaved: Math.round(saved.offset), offsetNow }
      })
    }

    await core("", 120)
    await report.shot("02-classic")

    await step("compacted", async () => {
      await openSession(input.compacted)
      const current = ctx.sessions.current()
      const mine = await allUsers(current)
      await jumpLink(mine[6].id)
      const arrived = await arrive(mine[6].id, 8000)
      await wait(800)
      const v = timeline().viewport
      v.scrollTop = Math.max(0, v.scrollTop - 260)
      await wait(800)
      const rows = [...v.querySelectorAll("[data-timeline-row]")]
      const notice = rows.find((row) => row.dataset.timelineRow === "Notice")
      return { users: mine.length, arrived: !!arrived.value, tags: rows.map((row) => row.dataset.timelineRow).join(" "), noticeIs: describe(notice), noticeText: notice?.textContent.trim().slice(0, 120) }
    })

    await step("switchTimeline", async () => {
      let opened = "layout.settings"
      try { ctx.layout.settings("experimental") } catch (error) { opened = "threw: " + error }
      await wait(1800)
      const switches = [...document.querySelectorAll('[role="switch"], input[type="checkbox"]')]
      const info = switches.map((el) => {
        let row = el
        for (let i = 0; i < 7 && row.parentElement; i++) { row = row.parentElement; if ((row.textContent ?? "").trim().length > 12) break }
        return { el, text: (row.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 110), checked: el.getAttribute("aria-checked") ?? String(el.checked) }
      })
      const target = info.find((item) => /new timeline|nueva l[ií]nea|nueva cronolog|l[ií]nea de tiempo nueva|timeline/i.test(item.text))
      await report.shot("05-settings")
      if (target) { target.el.click(); await wait(800) }
      const after = target ? target.el.getAttribute("aria-checked") ?? String(target.el.checked) : null
      return { opened, layoutKeys: Object.keys(ctx.layout), switches: info.map(({ text, checked }) => ({ text, checked })), found: target?.text ?? null, after }
    })
    await report.shot("06-settings-after")

    if (result.steps.switchTimeline?.after === "true") {
      await core("next:", 205)
      await report.shot("07-next")
    }
    result.finished = new Date().toISOString()
    await save(true)
  }

  run().catch((error) => {
    result.fatal = String(error && error.stack ? error.stack : error).slice(0, 800)
    save(true)
  })
}

module.exports = { default: Plugin.define({ i18n: { en: {} }, setup, main }) }
