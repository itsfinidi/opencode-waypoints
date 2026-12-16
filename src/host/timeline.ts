import { SEL } from "./selectors"

/** The elements of the routed session's timeline. */
export interface Timeline {
  /** The closest common ancestor of the header and the timeline. */
  pane: HTMLElement
  root: HTMLElement
  /** The element that scrolls. */
  viewport: HTMLElement
  /** The area the composer does not cover. */
  visible: HTMLElement
}

/** Where the strip goes, in window coordinates. */
export interface RailBox {
  top: number
  height: number
  /** Distance from the left edge of the window. The strip goes on the left. */
  left: number
  /** Distance from the right edge of the window, for right-to-left interfaces, where it goes on the right. */
  right: number
  /** Free px between each edge of the visible area and the text column. */
  roomLeft: number
  roomRight: number
}

/** Space kept between the strip and what surrounds it. */
export const RAIL_GAP = 8

/**
 * Finds the timeline that belongs to an element rendered in the session header.
 * Returns nothing, and never throws, when the app's structure is not the expected one.
 */
export function findTimeline(anchor: Element): Timeline | undefined {
  try {
    if (!anchor.isConnected) return undefined
    for (let pane = anchor.parentElement; pane; pane = pane.parentElement) {
      const root = pane.querySelector<HTMLElement>(SEL.scroll)
      if (!root) continue
      const viewport = root.querySelector<HTMLElement>(SEL.viewport)
      const visible = pane.querySelector<HTMLElement>(SEL.visible)
      return viewport && visible ? { pane, root, viewport, visible } : undefined
    }
  } catch {}
  return undefined
}

/** Height of the sticky header that covers the top of the timeline. */
export function titleHeight(timeline: Timeline): number {
  return timeline.pane.querySelector<HTMLElement>(SEL.sessionTitle)?.offsetHeight ?? 0
}

export function measure(timeline: Timeline): RailBox {
  const visible = timeline.visible.getBoundingClientRect()
  const title = titleHeight(timeline)
  const row = timeline.viewport.querySelector(SEL.row)?.getBoundingClientRect()
  // The strip is on the side the app's scrollbar is not, so neither distance has to clear it.
  return {
    top: visible.top + title + RAIL_GAP,
    height: Math.max(0, visible.height - title - 2 * RAIL_GAP),
    left: visible.left + RAIL_GAP,
    right: window.innerWidth - visible.right + RAIL_GAP,
    roomLeft: row ? row.left - visible.left : 0,
    roomRight: row ? visible.right - row.right : 0,
  }
}

/** Calls back, at most once per frame, when the timeline scrolls or anything changes its size or place. */
export function watch(timeline: Timeline, onChange: () => void): () => void {
  let frame: number | undefined
  const schedule = () => {
    if (frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      onChange()
    })
  }
  timeline.viewport.addEventListener("scroll", schedule, { passive: true })
  window.addEventListener("resize", schedule)
  const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(schedule)
  observer?.observe(timeline.visible)
  observer?.observe(timeline.root)
  return () => {
    timeline.viewport.removeEventListener("scroll", schedule)
    window.removeEventListener("resize", schedule)
    observer?.disconnect()
    if (frame !== undefined) cancelAnimationFrame(frame)
    frame = undefined
  }
}
