// "Use again": puts the text of one of the user's messages back in the composer, at the caret
// (on a new line after a draft that does not end in white space), for them to edit and send.
// Never sends, never replaces the draft, never touches attachments, model or agent. The text is
// read from the server only when it is wanted, and kept nowhere.
import type { MessageID } from "../model/types"
import type { Feed } from "../source/feed"
import { fetchUserText, safeID, type Request } from "../source/messages"
import { guard, guardAsync } from "../guard"
import type { ComposerBox } from "./composer"
import { shownList, type SessionTracker } from "./session"

/** Whether a message can be used again: its attachments stay behind ("ready-without-files"). */
export type ReuseState = "ready" | "ready-without-files" | "unavailable"

export interface Reuse {
  /** What a row or a button for this message of `sessionID` should offer now. Never throws. */
  state(sessionID: string, id: MessageID): ReuseState
  /**
   * Reads message `id` of `sessionID` again and inserts its text in the composer; does nothing when
   * `sessionID` is no longer the routed session. Never rejects.
   */
  run(sessionID: string, id: MessageID): Promise<void>
}

export interface ReuseDeps {
  feed: Feed
  session: SessionTracker
  composer: ComposerBox
  /** A GET to the server with this key. */
  request: (route: string) => Request
  /** Shows a short notice. Never message text. */
  toast: (text: string) => void
  t: (key: string) => string
}

export function createReuse(deps: ReuseDeps): Reuse {
  const { feed, session, composer, request, toast, t } = deps

  async function reuse(sessionID: string, id: MessageID): Promise<void> {
    const messageID = safeID(id)
    // The session and its server as they are now: the answer must still be for this one.
    const current = session.current()
    if (messageID === undefined || current === undefined) return
    // The row was offered for `sessionID`; the user went elsewhere before picking it: nothing to
    // ask, nothing to say, nothing to insert.
    if (safeID(sessionID) === undefined || current.id !== sessionID || !composer.routed(sessionID)) return
    let message: Awaited<ReturnType<typeof fetchUserText>>
    try {
      message = await fetchUserText(request(current.server), current.id, messageID)
    } catch {
      message = undefined
    }
    // The user may have gone to another session while the server answered: nothing to say or
    // insert there. (Settings cannot be seen from here; the app drops an insert made under it.)
    if (!composer.writable(current.id)) return
    // Empty or blank is as good as unreadable: there would be nothing to see in the composer.
    if (message === undefined || message.text.trim() === "") {
      toast(t("reuse.failed"))
      return
    }
    composer.insert(message.text)
  }

  return {
    state: (sessionID, id) =>
      guard(
        "reuse.state",
        (): ReuseState => {
          const shown = shownList(feed, session)
          if (shown === undefined || typeof sessionID !== "string" || shown.sessionID !== sessionID || typeof id !== "string") return "unavailable"
          const waypoint = shown.model.waypoints.get(id)
          // A message that was only an attachment has nothing to type again.
          if (waypoint === undefined || waypoint.preview === "" || !composer.writable(sessionID)) return "unavailable"
          return waypoint.files > 0 ? "ready-without-files" : "ready"
        },
        "unavailable",
      ),
    run: (sessionID, id) =>
      new Promise<void>((resolve) =>
        guardAsync("reuse.run", () => {
          const done = reuse(sessionID, id)
          // Settles either way; a failure is recorded by `guardAsync`.
          done.then(
            () => resolve(),
            () => resolve(),
          )
          return done
        }),
      ),
  }
}
