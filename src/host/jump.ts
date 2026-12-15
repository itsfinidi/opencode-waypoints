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
  timeline(): Timeline | undefined
  /** The key of the session on screen. */
  sessionKey(): string | undefined
}

export type JumpResult = "arrived" | "failed" | "cancelled"

/** Longest time spent loading history for one jump. */
export const JUMP_TIMEOUT = 20_000
/** Most step commands sent as a fallback. */
export const STEP_LIMIT = 200
// Measured on Desktop 2.5.1: a navigation lands in about 100 ms once the message is loaded,
// the router needs a moment between clearing the anchor and setting it again, and a step
// command needs about a third of a second before the next one.
const ARRIVE_TIMEOUT = 2_500
const CLEAR_WAIT = 40
const STEP_WAIT = 350
const POLL = 50
/** How far from the header a row may sit and still count as brought to the top. */
const TOP_REACH = 24

/** Whether each way of jumping worked the last time it was used, for the diagnostics. */
export const health: { jumpLink: "ok" | "missing" | "untested"; commands: "ok" | "missing" | "untested" } = { jumpLink: "untested", commands: "untested" }
export function resetHealth() {
  health.jumpLink = "untested"
  health.commands = "untested"
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Where the row of a user's message is: under the header, elsewhere on screen, or not on screen. */
function place(timeline: Timeline, id: MessageID): "top" | "visible" | "absent" {
  const row = document.getElementById(rowID(id))
  if (!row || !timeline.viewport.contains(row)) return "absent"
  const box = row.getBoundingClientRect()
  const top = timeline.viewport.getBoundingClientRect().top + titleHeight(timeline)
  if (Math.abs(box.top - top) <= TOP_REACH) return "top"
  return box.bottom > top + TOP_SLACK && box.top < timeline.visible.getBoundingClientRect().bottom ? "visible" : "absent"
}

/** A message is reached when it sits under the header, or is on screen and the session cannot scroll further. */
function reached(host: JumpHost, id: MessageID): boolean {
  const timeline = host.timeline()
  if (!timeline) return false
  const where = place(timeline, id)
  if (where === "top") return true
  const viewport = timeline.viewport
  return where === "visible" && viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < END_SLACK
}

/**
 * Asks the app's own router to go somewhere, the way a click on a link in a message does.
 * The window's location and history are never written: Desktop routes in memory.
 */
function follow(href: string) {
  const link = document.createElement("a")
  link.href = href
  link.setAttribute("replace", "")
  link.setAttribute("noscroll", "")
  link.hidden = true
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
  }
}

/**
 * Brings a user's message to the top of the timeline.
 *
 * It first makes the app load history up to the message, then navigates to the message's
 * anchor through the app's router, and if that does not bring the row it steps with the
 * app's previous/next commands. `steps` is how many of the user's messages the target is
 * after (positive) or before (negative) the one being read, for that fallback.
 */
export async function jump(host: JumpHost, target: { sessionKey: string; id: MessageID; steps: number }, signal: AbortSignal): Promise<JumpResult> {
  const stopped = () => signal.aborted || host.sessionKey() !== target.sessionKey
  try {
    if (stopped()) return "cancelled"

    const deadline = Date.now() + JUMP_TIMEOUT
    for (let pages = 0; !host.loaded(target.id) && host.more(); pages++) {
      if (pages >= MAX_PAGES || Date.now() > deadline) return "failed"
      await host.loadMore(signal)
      if (stopped()) return "cancelled"
    }
    if (!host.loaded(target.id) || !host.timeline()) return "failed"
    if (reached(host, target.id)) return "arrived"

    const waitFor = async (ms: number) => {
      for (let waited = 0; waited < ms; waited += POLL) {
        if (reached(host, target.id)) return true
        await sleep(POLL)
        if (stopped()) return false
      }
      return reached(host, target.id)
    }

    // The router ignores a navigation to the anchor it is already on, so clear it first.
    const path = host.path()
    follow(path)
    await sleep(CLEAR_WAIT)
    if (stopped()) return "cancelled"
    follow(`${path}#${rowID(target.id)}`)
    if (await waitFor(ARRIVE_TIMEOUT)) {
      health.jumpLink = "ok"
      return "arrived"
    }
    if (stopped()) return "cancelled"
    health.jumpLink = "missing"

    const command = target.steps < 0 ? COMMAND.previous : COMMAND.next
    for (let step = 0; step < Math.min(Math.abs(target.steps), STEP_LIMIT); step++) {
      if (!host.run(command)) break
      await sleep(STEP_WAIT)
      if (stopped()) return "cancelled"
      if (reached(host, target.id)) break
    }
    const arrived = reached(host, target.id)
    health.commands = arrived ? "ok" : "missing"
    return arrived ? "arrived" : "failed"
  } catch {
    return signal.aborted ? "cancelled" : "failed"
  }
}
