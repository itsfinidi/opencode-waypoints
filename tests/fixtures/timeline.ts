// A jsdom stand-in for the session timeline of OpenCode Desktop 2.5.1, with the nesting
// and attributes recorded in section 11 of the design. jsdom has no layout, so every
// rectangle is computed here from the numbers a test gives.

export interface RowSpec {
  tag: string
  /** The turn the row belongs to: the id every row carries in data-message-id. */
  turn: string
  /** Distance from the top of the scrolled content, in px. */
  top: number
  height: number
  /** A key for the row's virtual-list wrapper; defaults to one made from tag, turn and position. */
  key?: string
}

export interface TimelineSpec {
  rows?: RowSpec[]
  scrollTop?: number
  /** Total height of the scrolled content; defaults to the end of the last row. */
  scrollHeight?: number
  window?: { width: number; height: number }
  /** The pane holding the timeline. */
  pane?: { left: number; top: number; width: number; height: number }
  titleHeight?: number
  /** Height the composer covers at the bottom of the pane. */
  composerHeight?: number
  /** Width of the centred text column. */
  columnWidth?: number
  omit?: ("scroll" | "viewport" | "visible" | "title")[]
}

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) }) as DOMRect

export function makeTimeline(spec: TimelineSpec = {}) {
  const win = spec.window ?? { width: 1280, height: 763 }
  const pane = spec.pane ?? { left: 8, top: 44, width: 1264, height: 711 }
  const titleHeight = spec.titleHeight ?? 64
  const composerHeight = spec.composerHeight ?? 100
  const columnWidth = spec.columnWidth ?? 744
  const omit = new Set(spec.omit ?? [])
  let rows = spec.rows ?? []
  let scrollTop = spec.scrollTop ?? 0
  const contentHeight = () => spec.scrollHeight ?? Math.max(pane.height, ...rows.map((row) => row.top + row.height))

  Object.defineProperty(window, "innerWidth", { configurable: true, value: win.width })
  Object.defineProperty(window, "innerHeight", { configurable: true, value: win.height })
  document.body.replaceChildren()

  const el = (tag: string, attributes: Record<string, string> = {}, box?: () => DOMRect) => {
    const node = document.createElement(tag)
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
    if (box) node.getBoundingClientRect = box
    return node
  }

  const paneEl = el("div", { class: "relative w-full h-full" }, () => rect(pane.left, pane.top, pane.width, pane.height))
  const root = el("div", { "data-slot": "session-timeline-scroll", class: "scroll-view" }, () => rect(pane.left, pane.top, pane.width, pane.height))
  const viewport = el("div", { class: "scroll-view__viewport", "data-scrollable": "" }, () => rect(pane.left, pane.top, pane.width, pane.height))
  Object.defineProperties(viewport, {
    scrollTop: { configurable: true, get: () => scrollTop, set: (value: number) => (scrollTop = Math.max(0, Math.min(value, contentHeight() - pane.height))) },
    scrollHeight: { configurable: true, get: () => contentHeight() },
    clientHeight: { configurable: true, get: () => pane.height },
  })
  const content = el("div", { "data-timeline-virtual-content": "" })
  const layer = el("div", { class: "absolute inset-y-0" })
  content.append(layer)
  viewport.append(content)
  if (!omit.has("viewport")) root.append(viewport)

  const visible = el("div", { "data-slot": "session-timeline-visible" }, () => rect(pane.left, pane.top, pane.width, pane.height - composerHeight))
  const thumb = el("div", { class: "scroll-view__thumb" }, () => rect(pane.left + pane.width - 12, pane.top + 200, 12, 110))
  visible.append(thumb)

  const overlay = el("div", { class: "pointer-events-none absolute inset-x-0" })
  const title = el("div", { "data-session-title": "" }, () => rect(pane.left, pane.top, pane.width, titleHeight))
  Object.defineProperty(title, "offsetHeight", { configurable: true, get: () => titleHeight })
  const actions = el("div", { class: "session-header-actions" })
  const anchor = el("span", { hidden: "" })
  actions.append(anchor)
  title.append(actions)
  if (!omit.has("title")) overlay.append(title)
  else overlay.append(actions)

  if (!omit.has("scroll")) paneEl.append(root)
  if (!omit.has("visible")) paneEl.append(visible)
  paneEl.append(overlay)
  document.body.append(paneEl)

  const columnLeft = () => pane.left + (pane.width - columnWidth) / 2
  const rowElements = new Map<RowSpec, HTMLElement>()
  const render = () => {
    layer.replaceChildren()
    rowElements.clear()
    rows.forEach((row, index) => {
      const box = () => rect(columnLeft(), pane.top + row.top - scrollTop, columnWidth, row.height)
      const keyed = el("div", { "data-timeline-key": row.key ?? `${row.tag}:${row.turn}:${index}` })
      const indexed = el("div", { "data-index": String(index) })
      const attributes: Record<string, string> = { "data-timeline-row": row.tag, "data-message-id": row.turn }
      if (row.tag === "UserMessage") attributes.id = `message-${row.turn}`
      const node = el("div", attributes, box)
      indexed.append(node)
      keyed.append(indexed)
      layer.append(keyed)
      rowElements.set(row, node)
    })
  }
  render()

  return {
    anchor,
    pane: paneEl,
    root,
    viewport,
    visible,
    title,
    thumb,
    /** Replaces the mounted rows, as the virtual list does while scrolling. */
    setRows(next: RowSpec[]) {
      rows = next
      render()
    },
    row: (turn: string, tag = "UserMessage") => [...rowElements.entries()].find(([row]) => row.turn === turn && row.tag === tag)?.[1],
    get scrollTop() {
      return scrollTop
    },
    set scrollTop(value: number) {
      viewport.scrollTop = value
    },
  }
}

/** A run of turns, each a prompt of 65 px, a reply and a gap before the next prompt. */
export function turns(ids: string[], replyHeight = 60): RowSpec[] {
  const rows: RowSpec[] = []
  let top = 64
  ids.forEach((id, index) => {
    if (index > 0) {
      rows.push({ tag: "TurnGap", turn: id, top, height: 30 })
      top += 30
    }
    rows.push({ tag: "UserMessage", turn: id, top, height: 65, key: `user-message:${id}` })
    top += 65
    rows.push({ tag: "AssistantPart", turn: id, top, height: replyHeight, key: `assistant-part:${id}` })
    top += replyHeight
  })
  return rows
}
