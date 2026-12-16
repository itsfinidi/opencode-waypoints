import type { MessageID } from "../model/types"
import { MAX_PAGES } from "../source/fetch"
import { END_SLACK, TOP_SLACK } from "./active"
import { COMMAND, rowID } from "./selectors"
import { titleHeight, type Timeline } from "./timeline"

/** What a jump needs from the app. Everything here is read at the moment it is used. */
export interface JumpHost {
  /** The route of the session, without an anchor: `ctx.router.path()`. */
  path(): string
  /** Runs an app command by id: `ctx.commands.run`. */
  run(command: string): boolean
  /** Whether the app has this message loaded. */
  loaded(id: MessageID): boolean
  /** Whether the app can load older messages. */
  more(): boolean
  /** Loads one more page of older messages into the app. */
  loadMore(signal: AbortSignal): Promise<void>
  /** A message of the user next to this one: the one after it, or the one before the last. */
  neighbour(id: MessageID): MessageID | undefined
  timeline(): Timeline | undefined
  /** The key of the session on screen. */
  sessionKey(): string | undefined
}

export type JumpResult = "arrived" | "failed" | "cancelled"

/** Longest time spent loading history for one jump. */
export const JUMP_TIMEOUT = 20_000
/** Most step commands sent as a fallback. */
export const STEP_LIMIT = 200
// Measured on Desktop 2.5.1: once the message is loaded the app lands on it 70 to 190 ms
// after the navigation; a step command needs about a third of a second before the next.
const FIRST_WAIT = 600
const HOP_WAIT = 1_500
const HOP_GAP = 40
const STEP_WAIT = 350
const STEP_SETTLE = 600
const POLL = 50
/** How far from the header a row may sit and still count as already at the top. */
const TOP_REACH = 24
/** The row must hold its place this many checks in a row: the app may still be moving it. */
const STEADY = 5

/** Whether each way of jumping worked the last time it was used, for the diagnostics. */
export const health: { jumpLink: "ok" | "missing" | "untested"; commands: "ok" | "missing" | "untested" } = { jumpLink: "untested", commands: "untested" }
export function resetHealth() {
  health.jumpLink = "untested"
  health.commands = "untested"
}

// The anchor last navigated to in each session. The app's router keeps the anchor and
// ignores a navigation to the one it is already on; it cannot be read from a plugin.
const anchors = new Map<string, MessageID>()
export function forgetAnchors() {
  anchors.clear()
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** How far the row of a user's message is from its place under the header, and whether it is on screen. */
function locate(timeline: Timeline, id: MessageID): { delta: number; visible: boolean } | undefined {
  const row = document.getElementById(rowID(id))
  if (!row || !timeline.viewport.contains(row)) return undefined
  const box = row.getBoundingClientRect()
  const top = timeline.viewport.getBoundingClientRect().top + titleHeight(timeline)
  return { delta: box.top - top, visible: box.bottom > top + TOP_SLACK && box.top < timeline.visible.getBoundingClientRect().bottom }
}

const atEnd = (timeline: Timeline) => timeline.viewport.scrollHeight - timeline.viewport.scrollTop - timeline.viewport.clientHeight < END_SLACK

/** A message is reached when it sits under the header, or is on screen and the session cannot scroll further. */
function reached(host: JumpHost, id: MessageID, reach: number): boolean {
  const timeline = host.timeline()
  const place = timeline && locate(timeline, id)
  if (!timeline || !place) return false
  return Math.abs(place.delta) <= reach || (place.visible && place.delta > 0 && atEnd(timeline))
}

/**
 * Asks the app's own router to go to a message, the way a click on a link in a message
 * does. The window's location and history are never written: Desktop routes in memory.
 * The anchor is never cleared either: the app answers that by going to the end of the session.
 */
function follow(host: JumpHost, sessionKey: string, id: MessageID): boolean {
  const path = host.path()
  if (typeof path !== "string" || !path.startsWith("/")) return false
  const link = document.createElement("a")
  link.href = `${path}#${rowID(id)}`
  link.setAttribute("replace", "")
  link.setAttribute("noscroll", "")
  link.hidden = true
  // If a release stops the app's router from taking the click, the browser must not take
  // it either: it would navigate the whole window. The window is the last to see the event.
  let handled = true
  const guard = (event: Event) => {
    if (event.defaultPrevented) return
    event.preventDefault()
    handled = false
  }
  window.addEventListener("click", guard)
  document.body.append(link)
  try {
    link.click()
  } finally {
    window.removeEventListener("click", guard)
    link.remove()
  }
  if (handled) anchors.set(sessionKey, id)
  return handled
}

/**
 * Brings a user's message to the top of the timeline.
 *
 * It makes the app load history up to the message, then navigates to the message's
 * anchor through the app's router. The app mounts the row but may leave it behind the
 * header, so the row is then put in its place. If the anchor was already on this message
 * the navigation does nothing, and the jump goes through a neighbouring message instead.
 * As a last resort it steps with the app's previous/next commands: `steps` is how many
 * of the user's messages the target is after (positive) or before (negative) the one
 * being read. The user's own scrolling stops a jump.
 */
export async function jump(host: JumpHost, target: { sessionKey: string; id: MessageID; steps: number }, signal: AbortSignal): Promise<JumpResult> {
  const { sessionKey, id } = target
  let interrupted = false
  const interrupt = () => (interrupted = true)
  let watched: HTMLElement | undefined
  const stopped = () => interrupted || signal.aborted || host.sessionKey() !== sessionKey

  /** Waits for the row, puts it under the header, and is true once it has stayed there. */
  const settle = async (ms: number) => {
    let steady = 0
    for (let waited = 0; ; waited += POLL) {
      const timeline = host.timeline()
      const place = timeline && locate(timeline, id)
      if (timeline && place) {
        if (reached(host, id, 2)) {
          if (++steady >= STEADY) return true
        } else {
          steady = 0
          timeline.viewport.scrollTop += place.delta
        }
      } else steady = 0
      if (waited >= ms && steady === 0) return false
      await sleep(POLL)
      if (stopped()) return false
    }
  }

  try {
    if (stopped()) return "cancelled"

    const deadline = Date.now() + JUMP_TIMEOUT
    for (let pages = 0; !host.loaded(id) && host.more(); pages++) {
      if (pages >= MAX_PAGES || Date.now() > deadline) return "failed"
      await host.loadMore(signal)
      if (stopped()) return "cancelled"
    }
    if (!host.loaded(id) || !host.timeline()) return "failed"
    if (reached(host, id, TOP_REACH)) return "arrived"

    // From here on the view is being moved: the user turning the wheel takes it back.
    watched = host.timeline()?.viewport
    watched?.addEventListener("wheel", interrupt, { passive: true })
    watched?.addEventListener("touchmove", interrupt, { passive: true })

    let linked = true
    if (anchors.get(sessionKey) !== id) {
      linked = follow(host, sessionKey, id)
      if (linked && (await settle(FIRST_WAIT))) {
        health.jumpLink = "ok"
        return "arrived"
      }
      if (stopped()) return "cancelled"
    }

    // The anchor is, or seems to be, on this message already: go there from next door.
    const neighbour = host.neighbour(id)
    if (linked && neighbour !== undefined && host.loaded(neighbour) && follow(host, sessionKey, neighbour)) {
      await sleep(HOP_GAP)
      if (stopped()) return "cancelled"
      if (follow(host, sessionKey, id) && (await settle(HOP_WAIT))) {
        health.jumpLink = "ok"
        return "arrived"
      }
      if (stopped()) return "cancelled"
    }
    health.jumpLink = "missing"

    const command = target.steps < 0 ? COMMAND.previous : COMMAND.next
    for (let step = 0; step < Math.min(Math.abs(target.steps), STEP_LIMIT); step++) {
      if (!host.run(command)) break
      // The app moves its own anchor when it steps.
      anchors.delete(sessionKey)
      await sleep(STEP_WAIT)
      if (stopped()) return "cancelled"
      // Once the row is there it can be put in place directly: the app steps from its own
      // cursor, which need not be where the count started.
      const timeline = host.timeline()
      if (timeline && locate(timeline, id)) break
    }
    const arrived = await settle(STEP_SETTLE)
    if (stopped()) return "cancelled"
    health.commands = arrived ? "ok" : "missing"
    return arrived ? "arrived" : "failed"
  } catch {
    return signal.aborted ? "cancelled" : "failed"
  } finally {
    watched?.removeEventListener("wheel", interrupt)
    watched?.removeEventListener("touchmove", interrupt)
  }
}
