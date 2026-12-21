// "↑ #7 · 16:37" under each reply: the number of the question it answers, and when it was asked.
import { dayOf, formatTime, type DateText } from "../dates"
import type { Feed, FeedDeps } from "../source/feed"
import type { Ui } from "../view/ui"
import { guard } from "../guard"
import type { Replies } from "./replies"
import { shownList, type SessionTracker } from "./session"
import { readSettings, settingsValue } from "./settings"

export interface FooterDeps {
  ui: Ui
  feed: Feed
  session: SessionTracker
  store: StoreService
  replies: Replies
  /** Milliseconds, as `Date.now`. */
  now: () => number
  delay: FeedDeps["delay"]
}

/**
 * The `session.message.footer` slot. Nothing unless the setting is on and the routed session's
 * complete list numbers the question the reply answers, and the app has loaded both (`Replies`):
 * not while loading or failing, not in a subagent's session (its list numbers nothing), not for
 * another session, not for a reply whose question is not loaded. The time is written as the strip
 * writes it: the date joins it once the day of the question is over, so the footer draws again when
 * the local day changes.
 */
export function addFooter(ctx: WindowContext, deps: FooterDeps): void {
  const { ui, feed, session, store, replies, now, delay } = deps
  const i18n = ctx.GetService("I18n")
  const date: DateText = { date: (ms, style) => i18n.Date(ms, style), relativeDay: (days) => i18n.RelativeDay(days) ?? null }
  const changed = ctx.CreateSignal()
  const fire = () => guard("footer.changed", () => changed.Fire(), undefined)
  feed.onChange(fire)
  session.onChange(fire)
  replies.onChange(fire)
  settingsValue(store).Changed.Connect(fire)
  i18n.Changed.Connect(fire)

  // Once a minute, the local day is read again and the footer draws again only when it changed.
  // Not one long wait until midnight: a machine asleep at midnight, a clock or time zone that
  // changes, or a day of 23 or 25 hours would leave yesterday's times reading as today's.
  let tick: { cancel(): void } | undefined
  let disposed = false
  let drawn = guard("footer.day", () => dayOf(now()), 0)
  ctx.Disposing.Connect(() =>
    guard(
      "footer.dispose",
      () => {
        disposed = true
        tick?.cancel()
      },
      undefined,
    ),
  )
  const check = () =>
    guard(
      "footer.day",
      () => {
        if (disposed) return
        const today = dayOf(now())
        if (today !== drawn) {
          drawn = today
          fire()
        }
      },
      undefined,
    )
  const schedule = (): void =>
    guard(
      "footer.day",
      () => {
        if (disposed) return
        tick = delay(60, () => {
          check()
          schedule()
        })
      },
      undefined,
    )
  schedule()
  ctx.AddSlot({
    id: "answer",
    at: "session.message.footer",
    render: (_view, props) =>
      guard(
        "footer.render",
        () => {
          if (!readSettings(store).numbers) return null
          const shown = shownList(feed, session)
          const id = props?.messageId
          if (!shown || typeof id !== "string" || (props.sessionId !== undefined && props.sessionId !== shown.sessionID)) return null
          const question = replies.questionOf(id)
          const waypoint = question === undefined ? undefined : shown.model.waypoints.get(question)
          if (waypoint === undefined) return null
          const number = i18n.Number(waypoint.number)
          const time = formatTime(date, waypoint.created, now())
          const text = time === "" ? i18n.T("footer.answer", { number }) : i18n.T("footer.answerAt", { number, time })
          return ui.text(text, { size: 10, color: "text-weak" })
        },
        null,
      ),
  })
}
