// "↑ #7" under each reply: the number of the question it answers.
import type { Feed } from "../source/feed"
import type { Ui } from "../view/ui"
import { guard } from "./guard"
import { shownList, type SessionTracker } from "./session"
import { readSettings, settingsValue } from "./settings"

export interface FooterDeps {
  ui: Ui
  feed: Feed
  session: SessionTracker
  store: StoreService
}

/**
 * The `session.message.footer` slot. Nothing unless the setting is on and the routed session's
 * complete list knows the reply: not while loading or failing, not in a subagent's session
 * (its list numbers nothing), not for another session.
 */
export function addFooter(ctx: WindowContext, deps: FooterDeps): void {
  const { ui, feed, session, store } = deps
  const i18n = ctx.GetService("I18n")
  const changed = ctx.CreateSignal()
  const fire = () => guard("footer.changed", () => changed.Fire(), undefined)
  feed.onChange(fire)
  session.onChange(fire)
  settingsValue(store).Changed.Connect(fire)
  i18n.Changed.Connect(fire)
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
          const number = shown.answers.get(id)
          if (number === undefined) return null
          return ui.text(i18n.T("footer.answer", { number: i18n.Number(number) }), { size: 10, color: "text-weak" })
        },
        null,
      ),
  })
}
