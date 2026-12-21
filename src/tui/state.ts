// What the terminal part keeps: the marks and the grid setting in the terminal's own storage
// (`~/.local/state/opencode/<channel>/tui/`, apart from Desktop's marks), and the ★ filter and
// the window's focus in memory, gone when the terminal closes. Marks are kept as Desktop keeps
// them, a `MarkBook` keyed by `markKey("local", sessionID)`, and read through `readBook`.
import { guard } from "../guard"
import { markKey, marksOf, pruneMarks, readBook, setMark, withMarks, type MarkBook, type MarkColor, type Marks } from "../model/marks"
import type { MessageID } from "../model/types"

/** The terminal's `context.storage`: only what the part uses of it. */
export interface TuiStorage {
  store<Value extends object>(key: string, options: { readonly initial: Value }): readonly [Value, (mutation: (draft: Value) => void) => Promise<void>]
  memory<Value extends object>(key: string, options: { readonly initial: Value }): readonly [Value, (mutation: (draft: Value) => void) => void]
}

export interface TuiState {
  /** The marks of a session; none when they cannot be read. */
  marks(sessionID: string): Marks
  /** Marks a message, or with no colour removes its mark. Never rejects. */
  setMark(sessionID: string, id: MessageID, color: MarkColor | undefined): Promise<void>
  /** Drops the marks of messages missing from `existing`, the ids of a complete list. Never rejects. */
  prune(sessionID: string, existing: ReadonlySet<MessageID>): Promise<void>
  showGrid(): boolean
  toggleGrid(): Promise<void>
  onlyMarked(): boolean
  /** Turns the ★ filter on or off; every window goes back to the end. */
  toggleOnlyMarked(): void
  /** Where the user moved the window of a session; undefined follows the end. */
  focus(sessionID: string): number | undefined
  setFocus(sessionID: string, focus: number | undefined): void
}

type StoredBook = { version: number; sessions: Record<string, Record<MessageID, MarkColor>> }
type Settings = { showGrid: boolean }
type View = { onlyMarked: boolean; focus: Record<string, number> }

/** The terminal's own server is the only one its part reads: every key is "local". */
const keyOf = (sessionID: string) => markKey("local", sessionID)
const none = (): Marks => ({ version: 1, marks: {} })
/** A plain copy for the storage: never a draft or a store proxy inside another one. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** The part's state over the terminal's storage. Throws only when the storage itself does. */
export function createTuiState(storage: TuiStorage): TuiState {
  const [book, updateBook] = storage.store<StoredBook>("marks", { initial: { version: 1, sessions: {} } })
  const [settings, updateSettings] = storage.store<Settings>("settings", { initial: { showGrid: true } })
  const [view, updateView] = storage.memory<View>("view", { initial: { onlyMarked: false, focus: {} } })

  /** Applies `change` to the book. Nothing is written when it changes nothing. */
  const changeBook = (change: (current: MarkBook) => MarkBook): Promise<void> =>
    guard(
      "tui.marks",
      async () => {
        const current = readBook(book)
        if (change(current) === current) return
        // Read again from the draft: another write may have landed since.
        await updateBook((draft) => {
          const next = change(readBook(draft))
          draft.version = 1
          draft.sessions = plain(next.sessions)
        })
      },
      Promise.resolve(),
    )

  return {
    marks: (sessionID) => guard("tui.marks", () => marksOf(readBook(book), keyOf(sessionID)), none()),
    setMark: (sessionID, id, color) =>
      changeBook((current) => {
        const key = keyOf(sessionID)
        return withMarks(current, key, setMark(marksOf(current, key), id, color))
      }),
    prune: (sessionID, existing) =>
      changeBook((current) => {
        const key = keyOf(sessionID)
        return withMarks(current, key, pruneMarks(marksOf(current, key), existing))
      }),
    showGrid: () => guard("tui.settings", () => settings.showGrid !== false, true),
    toggleGrid: () =>
      guard(
        "tui.settings",
        async () =>
          updateSettings((draft) => {
            draft.showGrid = draft.showGrid === false
          }),
        Promise.resolve(),
      ),
    onlyMarked: () => guard("tui.view", () => view.onlyMarked === true, false),
    toggleOnlyMarked: () =>
      guard(
        "tui.view",
        () =>
          updateView((draft) => {
            draft.onlyMarked = draft.onlyMarked !== true
            draft.focus = {}
          }),
        undefined,
      ),
    focus: (sessionID) =>
      guard(
        "tui.view",
        () => {
          // Read as a property, which a Solid store tracks even before the key exists; an
          // inherited name such as "constructor" is a function, not a number.
          const focus = view.focus[sessionID]
          return typeof focus === "number" ? focus : undefined
        },
        undefined,
      ),
    setFocus: (sessionID, focus) =>
      guard(
        "tui.view",
        () =>
          updateView((draft) => {
            if (focus === undefined) delete draft.focus[sessionID]
            else draft.focus[sessionID] = focus
          }),
        undefined,
      ),
  }
}
