// "Remind the agent": puts the marked messages, which a compaction may have taken from the agent, in
// the composer for the user to edit and send. Never sends, never replaces the draft. The messages are
// read from the server only when asked for, one at a time, and kept nowhere.
import type { MessageID } from "../model/types"
import { excerpt, REMEMBER_MAX, remembered, reminder } from "../model/remember"
import type { Feed } from "../source/feed"
import { fetchUserText, type Request } from "../source/messages"
import { guard, guardAsync } from "../guard"
import type { ComposerBox } from "./composer"
import type { MarkStore } from "./marks"
import { shownList, type SessionTracker } from "./session"

export interface Remember {
  /** How many marked messages there are to remind of, all or before the compaction `before`; 0 when they cannot be used now. Never throws. */
  count(sessionID: string, before?: MessageID): number
  /** Puts them in the composer: all or, when one cannot be read, none and a notice. Nothing once another session is routed. Never throws. */
  run(sessionID: string, before?: MessageID): void
}

export interface RememberDeps {
  feed: Feed
  session: SessionTracker
  marks: MarkStore
  composer: ComposerBox
  /** A GET to the server with this key. */
  request: (route: string) => Request
  /** Shows a short notice. Never message text. */
  toast: (text: string) => void
  t: (key: string) => string
}

export function createRemember(deps: RememberDeps): Remember {
  const { feed, session, marks, composer, request, toast, t } = deps
  /** A second press while the messages are being read must not put them in twice. */
  let busy = false

  const list = (sessionID: string, before: MessageID | undefined) => {
    const shown = shownList(feed, session)
    return shown?.sessionID === sessionID ? remembered(shown.model, marks.of(shown.key), marks.names(shown.key), before) : undefined
  }

  async function remind(sessionID: string, before: MessageID | undefined): Promise<void> {
    const current = session.current()
    if (current?.id !== sessionID || !composer.routed(sessionID)) return
    const found = composer.writable(sessionID) ? list(sessionID, before) : undefined
    if (found === undefined) return toast(t("remember.failed"))
    if (found.length === 0) return toast(t("remember.none"))
    const picked = found.slice(-REMEMBER_MAX)
    let shortened = picked.length < found.length
    const parts: Parameters<typeof reminder>[1][number][] = []
    for (const { id, number, name } of picked) {
      const message = await fetchUserText(request(current.server), sessionID, id).catch(() => undefined)
      // The user may have gone to another session meanwhile: nothing to say or insert there.
      if (session.current()?.server !== current.server || !composer.writable(sessionID)) return
      if (message === undefined) return toast(t("remember.failed"))
      const { text, cut } = excerpt(message.text)
      shortened ||= cut
      if (text || name) parts.push({ number, ...(name ? { name } : {}), text })
    }
    if (parts.length === 0) return toast(t("remember.none"))
    composer.insert(reminder(t("remember.intro"), parts))
    if (shortened) toast(t("remember.shortened"))
  }

  return {
    count: (sessionID, before) => guard("remember.count", () => (composer.writable(sessionID) ? (list(sessionID, before)?.length ?? 0) : 0), 0),
    run(sessionID, before) {
      if (busy) return
      busy = true
      guardAsync("remember.run", () => remind(sessionID, before).finally(() => (busy = false)))
    },
  }
}
