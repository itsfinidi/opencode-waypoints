// The marks of every session, in the `marks` store that every window shares.
import { dropSession, EMPTY_BOOK, marksOf, pruneMarks, readBook, setMark, withMarks, type MarkBook, type MarkColor, type Marks } from "../model/marks"
import type { MessageID } from "../model/types"
import type { Feed } from "../source/feed"
import { guard } from "../guard"

export interface MarkStore {
  /** The marks of the session with this book key. */
  of(key: string): Marks
  /** Marks a message, or with no colour removes its mark. */
  set(key: string, id: MessageID, color: MarkColor | undefined): void
  /** Drops the marks of messages that a complete list no longer has. */
  prune(key: string, existing: ReadonlySet<MessageID>): void
  /** Drops every mark of a session the server says is gone. */
  drop(key: string): void
  /** Calls `listener` after any change, from this window or another. */
  onChange(listener: () => void): void
}

/**
 * The marks in `Store`. Every change reads what is stored first, so a change from another
 * window is never written over; nothing is written when nothing changes.
 */
export function createMarkStore(store: StoreService): MarkStore {
  const value = store.Value<unknown>("marks", EMPTY_BOOK)
  // Reading the book walks every mark; it is read again only after a change.
  let cached: { version: number; book: MarkBook } | undefined
  value.Changed.Connect(() => void (cached = undefined))
  const read = (): MarkBook => {
    const version = value.Version()
    if (cached?.version !== version) cached = { version, book: readBook(value.Get()) }
    return cached.book
  }
  const change = (next: (book: MarkBook) => MarkBook) => {
    cached = undefined
    const book = read()
    const after = next(book)
    if (after !== book) value.Set(after)
  }
  return {
    of: (key) => marksOf(read(), key),
    set: (key, id, color) => change((book) => withMarks(book, key, setMark(marksOf(book, key), id, color))),
    prune: (key, existing) => change((book) => withMarks(book, key, pruneMarks(marksOf(book, key), existing))),
    drop: (key) => change((book) => dropSession(book, key)),
    onChange: (listener) => void value.Changed.Connect(() => guard("marks.changed", listener, undefined)),
  }
}

/**
 * Keeps the marks of the session the feed shows in step with it: pruned by every complete
 * list, dropped when the server says the session is gone. Nothing else ever removes one.
 * `keyOf` gives the book key of a session id only while that session is the one shown.
 */
export function keepMarks(feed: Feed, marks: MarkStore, keyOf: (sessionID: string) => string | undefined): void {
  feed.onChange(() =>
    guard(
      "marks.feed",
      () => {
        const state = feed.state()
        if (state.status !== "ready" && state.status !== "gone") return
        const key = keyOf(state.sessionID)
        if (key === undefined) return
        if (state.status === "ready") marks.prune(key, state.existing)
        else marks.drop(key)
      },
      undefined,
    ),
  )
}
