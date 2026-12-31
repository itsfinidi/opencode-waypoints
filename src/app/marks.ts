// The marks of every session, in the `marks` store that every window shares, and the names the
// user gave to some, in the `names` store.
import { dropSession, EMPTY_BOOK, marksOf, pruneMarks, readBook, setMark, withMarks, type MarkBook, type MarkColor, type Marks } from "../model/marks"
import { dropNames, EMPTY_NAMES, keepNames, namesOf, readNames, withName, type NameBook } from "../model/names"
import type { MessageID } from "../model/types"
import type { Feed } from "../source/feed"
import { guard } from "../guard"

export interface MarkStore {
  /** The marks of the session with this book key. */
  of(key: string): Marks
  /** The names of that session's marks, by message; none when they cannot be read. A name may outlive its mark: show it only with one. */
  names(key: string): Readonly<Record<MessageID, string>>
  /** Marks a message, or with no colour removes its mark and its name. A new colour keeps the name. */
  set(key: string, id: MessageID, color: MarkColor | undefined): void
  /** Names the mark of a message, or with an empty text removes its name. False when it was not saved: no mark, or no store. */
  setName(key: string, id: MessageID, text: string): boolean
  /** Drops the marks of messages that a complete list no longer has. An empty list drops none. */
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
  const marked = (key: string, id: MessageID) => marksOf(read(), key).marks[id] !== undefined
  const names = createNames(store)
  return {
    of: (key) => marksOf(read(), key),
    names: (key) => namesOf(names.read(), key),
    set(key, id, color) {
      const before = marked(key, id)
      change((book) => withMarks(book, key, setMark(marksOf(book, key), id, color)))
      // A mark made anew starts without the name an older one may have left.
      if (color === undefined || !before) names.change((book) => withName(book, key, id, undefined))
    },
    setName: (key, id, text) => marked(key, id) && names.change((book) => withName(book, key, id, text)),
    prune(key, existing) {
      change((book) => withMarks(book, key, pruneMarks(marksOf(book, key), existing)))
      // Also a name left without its mark, as a version that knows no names leaves it.
      names.change((book) => keepNames(book, key, new Set(Object.keys(marksOf(read(), key).marks))))
    },
    drop(key) {
      change((book) => dropSession(book, key))
      names.change((book) => dropNames(book, key))
    },
    onChange(listener) {
      value.Changed.Connect(() => guard("marks.changed", listener, undefined))
      names.onChange(listener)
    },
  }
}

/** The `names` store. It fails on its own: without it the marks work as before, only unnamed. */
function createNames(store: StoreService) {
  const value = guard("names", () => store.Value<unknown>("names", EMPTY_NAMES), undefined)
  let cached: { version: number; book: NameBook } | undefined
  guard("names", () => value?.Changed.Connect(() => void (cached = undefined)), undefined)
  const load = (from: StoreValue<unknown>): NameBook => {
    const version = from.Version()
    if (cached?.version !== version) cached = { version, book: readNames(from.Get()) }
    return cached.book
  }
  return {
    read: () => guard("names", () => (value ? load(value) : EMPTY_NAMES), EMPTY_NAMES),
    /** Applies `next` to what is stored now. False when the store failed. */
    change: (next: (book: NameBook) => NameBook): boolean =>
      guard(
        "names",
        () => {
          if (!value) return false
          cached = undefined
          const book = load(value)
          const after = next(book)
          if (after !== book) value.Set(after)
          return true
        },
        false,
      ),
    onChange: (listener: () => void) => guard("names", () => void value?.Changed.Connect(() => guard("names.changed", listener, undefined)), undefined),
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
        if (state.status === "gone") marks.drop(key)
        else if (state.prunes) marks.prune(key, state.existing)
      },
      undefined,
    ),
  )
}
