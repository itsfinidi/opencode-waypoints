// Puts the plugin together in one window. `index.ts` hands it the app's `ui` and `task`;
// a test hands it fakes.
import { markKey } from "../model/marks"
import { createFeed, type FeedDeps } from "../source/feed"
import type { Ui } from "../view/ui"
import { addCommands } from "./commands"
import { createComposer } from "./composer"
import { createParts } from "./contributions"
import { showDiagnose } from "./diagnose"
import { trackEnds } from "./ends"
import { findMessage } from "./find"
import { addFooter } from "./footer"
import { guard } from "../guard"
import { createMarkStore, keepMarks } from "./marks"
import { addMenus } from "./menus"
import { addRail, appTexts, type Rail } from "./rail"
import { createRemember } from "./remember"
import { trackReplies } from "./replies"
import { createReuse } from "./reuse"
import { serverRequest, sessionFacts, trackSession } from "./session"
import { addSettingsPage } from "./settings"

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
      // Every request goes to the server the feed opened its session with, never to a later one.
      const feed = createFeed({
        request: (path, route) => serverRequest(server, route)(path),
        facts: (sessionID, route) => sessionFacts(serverRequest(server, route))(sessionID),
        delay,
        now: () => Date.now(),
      })
      const session = trackSession(ctx, feed)
      const replies = trackReplies(ctx, session)
      const marks = createMarkStore(store)
      // Marks are pruned against the list of the session shown, under its own server's key.
      keepMarks(feed, marks, (sessionID) => {
        const shown = session.current()
        return shown?.id === sessionID ? markKey(shown.server, shown.id) : undefined
      })
      // Each part on its own: one that fails is left out and `diagnose` names it.
      const parts = createParts()
      // Reads a message only when asked to use it again, from the server of the session it is in.
      const reads = {
        feed,
        session,
        composer: createComposer(ctx),
        request: (route: string) => serverRequest(server, route),
        toast: (text: string) => guard("toast", () => void ctx.GetService("Toast").Show({ title: text }), undefined),
        t: (key: string) => ctx.GetService("I18n").T(key),
      }
      const reuse = createReuse(reads)
      const remember = createRemember({ ...reads, marks })
      const find = () => findMessage(ctx, { feed, session, marks, texts: appTexts(ctx.GetService("I18n")), toast: reads.toast, jump: (sessionID, id) => rail?.jump(sessionID, id) })
      const remind = () => {
        const current = session.current()
        if (current) remember.run(current.id)
      }
      let rail: Rail | undefined
      parts.add("rail", () => void (rail = addRail(ctx, { ui: host.ui, feed, session, marks, store, delay, replies, ends: trackEnds(ctx, { ui: host.ui, session, replies, delay }), reuse, remember })))
      parts.add("answer", () => addFooter(ctx, { ui: host.ui, feed, session, store, replies, now: () => Date.now(), delay }))
      addMenus(ctx, { ui: host.ui, feed, session, marks, replies, reuse, parts })
      parts.add("settings", () => addSettingsPage(ctx, host.ui))
      parts.add("commands", () => addCommands(ctx, { store, rail, find, remind, diagnose: () => showDiagnose(ctx, { feed, parts, place: () => rail?.place() }) }))
      guard(
        "dispose",
        () =>
          ctx.Disposing.Connect(() =>
            guard(
              "dispose",
              () => {
                feed.close()
                rail?.dispose()
              },
              undefined,
            ),
          ),
        undefined,
      )
      session.start()
    },
    undefined,
  )
}
