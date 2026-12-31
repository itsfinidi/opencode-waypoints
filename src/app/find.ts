// "Find a message": the app's own list dialog with the user's messages, which filters as they type,
// and a jump to the one picked. It has what the strip already keeps: the start of each message.
import { formatTime } from "../dates"
import type { MessageID } from "../model/types"
import type { Feed } from "../source/feed"
import type { Texts } from "../view/texts"
import type { MarkStore } from "./marks"
import { shownList, type SessionTracker } from "./session"

export interface FindDeps {
  feed: Feed
  session: SessionTracker
  marks: MarkStore
  texts: Texts
  toast: (text: string) => void
  jump: (sessionID: string, id: MessageID) => void
}

/** Asks for a message, newest first, and goes to it. Rejects when the dialog does: the caller guards. */
export async function findMessage(ctx: WindowContext, deps: FindDeps): Promise<void> {
  const { texts: x } = deps
  const shown = shownList(deps.feed, deps.session)
  if (shown === undefined || shown.model.count === 0) return deps.toast(x.t("find.none"))
  const names = deps.marks.names(shown.key)
  const marks = deps.marks.of(shown.key).marks
  const options = [...shown.model.waypoints.values()].reverse().map((item) => {
    const name = marks[item.id] === undefined ? undefined : names[item.id]
    const text = item.preview || x.t("preview.attachments", { count: item.files })
    return { value: item.id, label: `#${x.number(item.number)} · ${name ? `${name} · ` : ""}${text}`, description: formatTime(x.date, item.created, x.now()) }
  })
  const picked = await ctx.GetService("Dialog").SelectAsync({ title: x.t("find.title"), placeholder: x.t("find.placeholder"), options })
  if (typeof picked === "string") deps.jump(shown.sessionID, picked)
}
