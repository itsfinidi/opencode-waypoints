// Puts the plugin together in one window. `index.ts` hands it the app's `ui` and `task`;
// a test hands it fakes.
import { markKey } from "../model/marks"
import { createFeed, type FeedDeps } from "../source/feed"
import type { Ui } from "../view/ui"
import { guard } from "./guard"
import { createMarkStore, keepMarks } from "./marks"
import { addRail } from "./rail"
import { serverRequest, sessionFacts, trackSession } from "./session"

/** What the window takes from the app besides its context. */
export interface Host {
  ui: Ui
  task: Pick<TaskLibrary, "delay">
}

/**
 * `task.delay` that never throws and never calls back before it returns; a callback that
 * throws is recorded. Cancelling after the callback ran does nothing.
 */
export function safeDelay(task: Host["task"]): FeedDeps["delay"] {
  return (seconds, fn) => {
    let returned = false
    let cancelled = false
    const call = () => {
      if (!cancelled) guard("timer", fn, undefined)
    }
    const handle = guard("timer", () => task.delay(seconds, () => (returned ? call() : void Promise.resolve().then(call))), undefined)
    returned = true
    return {
      cancel() {
        cancelled = true
        guard("timer", () => handle?.cancel(), undefined)
      },
    }
  }
}

export function startWindow(ctx: WindowContext, host: Host): void {
  guard(
    "setup",
    () => {
      const server = ctx.GetService("Server")
      const store = ctx.GetService("Store")
      const delay = safeDelay(host.task)
      // The closures below run only after `start`, when `session` is set.
      const request = serverRequest(server, () => session.current()?.server)
      const feed = createFeed({ request, facts: sessionFacts(request), delay, now: () => Date.now() })
      const session = trackSession(ctx, feed)
      const marks = createMarkStore(store)
      // Marks are pruned against the list of the session shown, under its own server's key.
      keepMarks(feed, marks, (sessionID) => {
        const shown = session.current()
        return shown?.id === sessionID ? markKey(shown.server, shown.id) : undefined
      })
      guard("rail", () => addRail(ctx, { ui: host.ui, feed, session, marks, store, delay }), undefined)
      session.start()
    },
    undefined,
  )
}
