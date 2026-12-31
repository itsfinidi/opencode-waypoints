// The box where the user types: whether it is the one of a session, and putting text in it, at the
// caret (on a new line after a draft that does not end in white space). Never sends, never replaces.
import { safeID, shape } from "../source/messages"

export interface ComposerBox {
  /** The window shows `sessionID`. */
  routed(sessionID: string): boolean
  /**
   * The session on screen is `sessionID` and has a composer: not a draft, not another session.
   * The plugin cannot see Settings: with Settings open the composer stays active and the session
   * routed, and the app drops an insert made then.
   */
  writable(sessionID: string): boolean
  /** Puts `text` at the caret and gives the composer the keyboard. */
  insert(text: string): void
}

/** After a draft that does not end in white space, the text starts a line of its own. */
const onItsOwnLine = (draft: string, text: string) => (draft === "" || /\s$/.test(draft) ? text : `\n${text}`)

/** The services are asked for at each use: one that is missing makes the box unavailable, not the window. Every method may throw: the caller guards. */
export function createComposer(ctx: WindowContext): ComposerBox {
  const composer = () => ctx.GetService("Composer")
  const routed = (sessionID: string) => safeID(shape(ctx.GetService("Sessions").Routed())?.id) === sessionID
  /** What is written now, or "" when it cannot say. Only ever compared, never kept. */
  const draft = (): string => {
    try {
      const text: unknown = composer().Text()
      return typeof text === "string" ? text : ""
    } catch {
      return ""
    }
  }
  return {
    routed,
    writable: (sessionID) => composer().Active() === true && routed(sessionID),
    insert(text) {
      const box = composer()
      box.InsertText(onItsOwnLine(draft(), text))
      box.Focus()
    },
  }
}
