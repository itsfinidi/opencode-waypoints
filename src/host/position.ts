import type { ReadingPoint } from "../model/back"
import { END_SLACK, TOP_SLACK } from "./active"
import { jump, type JumpHost, type JumpResult } from "./jump"
import { SEL } from "./selectors"
import { titleHeight, type Timeline } from "./timeline"

const POLL = 50
const MOUNT_TIMEOUT = 1_000
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Top of the reading area: just under the sticky header. */
const readingTop = (timeline: Timeline) => timeline.viewport.getBoundingClientRect().top + titleHeight(timeline)

/** Remembers where the user is reading, exactly enough to come back to the same height. */
export function capture(timeline: Timeline): ReadingPoint {
  const viewport = timeline.viewport
  if (viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < END_SLACK) return { kind: "end" }
  const top = readingTop(timeline)
  for (const row of viewport.querySelectorAll<HTMLElement>(SEL.readingRow)) {
    const box = row.getBoundingClientRect()
    if (box.bottom <= top + TOP_SLACK) continue
    const key = row.closest<HTMLElement>(SEL.keyed)?.dataset.timelineKey
    const turnID = row.dataset.messageId
    if (key === undefined || turnID === undefined) break
    return { kind: "row", turnID, key, offset: Math.round(box.top - top) }
  }
  return { kind: "end" }
}

const keyedRow = (timeline: Timeline, key: string) => timeline.viewport.querySelector<HTMLElement>(`[data-timeline-key="${CSS.escape(key)}"] [data-timeline-row]`)

/**
 * Returns to a remembered reading point. For a row, the app is first asked to show the
 * row's turn if the virtual list no longer has it, and the scroll position is then
 * corrected so the row sits at the height it had. Writing the scroll position holds
 * because the reader is away from the end, where the app does not follow new content.
 */
export async function restore(host: JumpHost, point: ReadingPoint, signal: AbortSignal, sessionKey = host.sessionKey()): Promise<JumpResult> {
  const stopped = () => signal.aborted || sessionKey === undefined || host.sessionKey() !== sessionKey
  try {
    if (stopped()) return "cancelled"
    const timeline = host.timeline()
    if (!timeline) return "failed"
    if (point.kind === "end") {
      timeline.viewport.scrollTop = timeline.viewport.scrollHeight
      return "arrived"
    }

    let jumped: JumpResult | undefined
    if (!keyedRow(timeline, point.key)) {
      jumped = await jump(host, { sessionKey: sessionKey!, id: point.turnID, steps: 0 }, signal)
      if (jumped === "cancelled") return "cancelled"
      for (let waited = 0; waited < MOUNT_TIMEOUT && !keyedRow(host.timeline() ?? timeline, point.key); waited += POLL) {
        await sleep(POLL)
        if (stopped()) return "cancelled"
      }
    }
    const now = host.timeline()
    const row = now && keyedRow(now, point.key)
    // Without the row itself, being at the start of its turn is the best that can be done.
    if (!now || !row) return jumped === "arrived" ? "arrived" : "failed"
    now.viewport.scrollTop += row.getBoundingClientRect().top - readingTop(now) - point.offset
    return "arrived"
  } catch {
    return signal.aborted ? "cancelled" : "failed"
  }
}
