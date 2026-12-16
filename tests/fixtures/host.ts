// A fake of what the jump needs from the app, on top of the jsdom timeline.
import { vi } from "vitest"
import type { JumpHost } from "../../src/host/jump"
import { findTimeline } from "../../src/host/timeline"
import { makeTimeline, turns } from "./timeline"

export const PATH = "/server/c2lkZWNhcg/session/ses_1"

export interface FakeHostOptions {
  /** How many prompts the session has; they are msg_001, msg_002… */
  count?: number
  /** Prompts loaded in the app at the start: the newest `loaded` ones. */
  loaded?: number
  /** Prompts each loadMore adds. */
  page?: number
  /** Whether the app follows a link to a message by scrolling to it. */
  followsLinks?: boolean
  /** Whether the app's router handles link clicks at all. False after a release that changed it. */
  interceptsLinks?: boolean
  /** Where the app leaves the row: under the header, or 64 px higher, hidden behind it. */
  landing?: "top" | "behindHeader"
  /** Whether the step commands move the view. */
  stepsMove?: boolean
  /** What the step commands return. */
  stepsReturn?: boolean
  /** The step commands move from the message the anchor is on, as the app does after it accepted a link it did not scroll to. */
  stepsFromAnchor?: boolean
  scrollTop?: number
}

export const id = (number: number) => `msg_${String(number).padStart(3, "0")}`

/**
 * The app as a jump sees it: a virtual list that only mounts rows near the viewport, and a
 * router that ignores a link to the anchor it is already on and goes to the end of the
 * session when the anchor is cleared.
 */
export function fakeHost(options: FakeHostOptions = {}) {
  const count = options.count ?? 30
  const ids = Array.from({ length: count }, (_, index) => id(index + 1))
  const all = turns(ids)
  const fixture = makeTimeline({ rows: all, scrollTop: options.scrollTop ?? 0, scrollHeight: all.at(-1)!.top + all.at(-1)!.height })
  let firstLoaded = count - (options.loaded ?? count)
  let key: string | undefined = "sidecar\nses_1"
  let anchor = ""
  const clicks: string[] = []
  /** Links the router did not handle; the browser would navigate the window to them. */
  const unhandled: string[] = []
  const commands: string[] = []
  let loads = 0
  let cursor: number | undefined
  let onLoad: (() => void) | undefined

  /** Mounts only the rows near the viewport, as the virtual list does. */
  const mount = () => fixture.setRows(all.filter((row) => row.top + row.height > fixture.scrollTop - 300 && row.top < fixture.scrollTop + 711 + 300))
  const scrollTo = (top: number) => {
    fixture.scrollTop = top
    mount()
  }
  /** Scrolls so prompt `number` sits right under the header, like the app after a jump. */
  const show = (number: number) => scrollTo((number - 1) * 155)
  const numberInView = () => Math.round(fixture.scrollTop / 155) + 1
  mount()

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a")
    if (!link) return
    if (options.interceptsLinks === false) return void unhandled.push(link.getAttribute("href") ?? "")
    event.preventDefault()
    const href = link.getAttribute("href") ?? ""
    clicks.push(`${href}${link.hasAttribute("replace") ? " replace" : ""}${link.hasAttribute("noscroll") ? " noscroll" : ""}`)
    const hash = href.split("#")[1] ?? ""
    if (hash === anchor) return
    anchor = hash
    if (!hash) return scrollTo(fixture.viewport.scrollHeight)
    const target = hash.match(/^message-(msg_\d+)$/)?.[1]
    if (!target || options.followsLinks === false || ids.indexOf(target) < firstLoaded) return
    scrollTo(ids.indexOf(target) * 155 + (options.landing === "behindHeader" ? 64 : 0))
  }
  document.addEventListener("click", onClick)

  const host: JumpHost = {
    path: () => PATH,
    run(command) {
      commands.push(command)
      if (options.stepsReturn === false) return false
      const delta = command === "message.next" ? 1 : -1
      if (options.stepsFromAnchor) {
        cursor = Math.max(1, Math.min(count, (cursor ?? ids.indexOf(anchor.replace("message-", "")) + 1) + delta))
        show(cursor)
      } else if (options.stepsMove) show(Math.max(1, Math.min(count, numberInView() + delta)))
      return true
    },
    loaded: (target) => ids.indexOf(target) >= firstLoaded,
    more: () => firstLoaded > 0,
    async loadMore(signal) {
      loads++
      onLoad?.()
      signal.throwIfAborted()
      firstLoaded = Math.max(0, firstLoaded - (options.page ?? 5))
    },
    neighbour: (target) => ids[ids.indexOf(target) + 1] ?? ids[ids.indexOf(target) - 1],
    timeline: () => findTimeline(fixture.anchor),
    sessionKey: () => key,
  }

  return {
    host,
    fixture,
    clicks,
    unhandled,
    commands,
    show,
    scrollTo,
    numberInView,
    /** The app moved its own anchor, as its previous/next commands do. */
    setAnchor: (number: number) => (anchor = `message-${id(number)}`),
    get loads() {
      return loads
    },
    hashClicks: () => clicks.filter((click) => click.includes("#message-")),
    bareClicks: () => clicks.filter((click) => !click.includes("#")),
    switchSession: () => (key = "sidecar\nses_2"),
    whenLoading: (callback: () => void) => (onLoad = callback),
    dispose: () => document.removeEventListener("click", onClick),
  }
}

/** Runs a promise to its end while advancing fake timers. */
export async function finish<T>(promise: Promise<T>, ms = 30_000): Promise<T> {
  let done = false
  const tracked = promise.finally(() => (done = true))
  for (let elapsed = 0; elapsed < ms && !done; elapsed += 50) await vi.advanceTimersByTimeAsync(50)
  return tracked
}
