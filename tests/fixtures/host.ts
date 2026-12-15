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
  /** Whether the app follows a link to a message by scrolling it under the header. */
  followsLinks?: boolean
  /** Whether the step commands move the view. */
  stepsMove?: boolean
  /** What the step commands return. */
  stepsReturn?: boolean
  scrollTop?: number
}

export const id = (number: number) => `msg_${String(number).padStart(3, "0")}`

export function fakeHost(options: FakeHostOptions = {}) {
  const count = options.count ?? 30
  const ids = Array.from({ length: count }, (_, index) => id(index + 1))
  const fixture = makeTimeline({ rows: turns(ids), scrollTop: options.scrollTop ?? 0 })
  let firstLoaded = count - (options.loaded ?? count)
  let key: string | undefined = "sidecar\nses_1"
  const clicks: string[] = []
  const commands: string[] = []
  let loads = 0
  let onLoad: (() => void) | undefined

  /** Scrolls so prompt `number` sits right under the header, like the app after a jump. */
  const show = (number: number) => (fixture.scrollTop = (number - 1) * 155)
  const numberInView = () => Math.round(fixture.scrollTop / 155) + 1

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.("a")
    if (!link) return
    event.preventDefault()
    const href = link.getAttribute("href") ?? ""
    clicks.push(`${href}${link.hasAttribute("replace") ? " replace" : ""}${link.hasAttribute("noscroll") ? " noscroll" : ""}`)
    const target = href.match(/#message-(msg_\d+)$/)?.[1]
    if (target && options.followsLinks !== false && ids.indexOf(target) >= firstLoaded) show(ids.indexOf(target) + 1)
  }
  document.addEventListener("click", onClick)

  const host: JumpHost = {
    path: () => PATH,
    run(command) {
      commands.push(command)
      if (options.stepsReturn === false) return false
      if (options.stepsMove) show(Math.max(1, Math.min(count, numberInView() + (command === "message.next" ? 1 : -1))))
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
    timeline: () => findTimeline(fixture.anchor),
    sessionKey: () => key,
  }

  return {
    host,
    fixture,
    clicks,
    commands,
    show,
    numberInView,
    get loads() {
      return loads
    },
    hashClicks: () => clicks.filter((click) => click.includes("#message-")),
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
