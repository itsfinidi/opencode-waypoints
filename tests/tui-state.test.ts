import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { createTuiState, type TuiStorage } from "../src/tui/state"

const SESSION = "ses_sample0000000000000000"
const OTHER = "ses_other000000000000000000"

/**
 * The terminal's storage as 2.6.6 has it: `store` persists, its update is async and gets a
 * mutable draft; `memory` updates at once. Records every write, and what is on disk as JSON.
 */
function fakeStorage(saved: Record<string, unknown> = {}) {
  const writes: string[] = []
  const stores = new Map<string, Record<string, unknown>>()
  const memories = new Map<string, Record<string, unknown>>()
  const storage: TuiStorage = {
    store<Value extends object>(key: string, options: { readonly initial: Value }) {
      const value = (stores.get(key) ?? structuredClone(saved[key] ?? options.initial)) as Value & Record<string, unknown>
      stores.set(key, value)
      return [
        value,
        async (mutation: (draft: Value) => void) => {
          mutation(value)
          writes.push(key)
        },
      ] as const
    },
    memory<Value extends object>(key: string, options: { readonly initial: Value }) {
      const value = (memories.get(key) ?? structuredClone(options.initial)) as Value & Record<string, unknown>
      memories.set(key, value)
      return [value, (mutation: (draft: Value) => void) => mutation(value)] as const
    },
  }
  const disk = (key: string) => JSON.parse(JSON.stringify(stores.get(key)))
  return { storage, writes, disk }
}

describe("marks", () => {
  test("a mark is kept under the session's key, as a plain book", async () => {
    const { storage, disk } = fakeStorage()
    const state = createTuiState(storage)
    expect(state.marks(SESSION)).toEqual({ version: 1, marks: {} })
    await state.setMark(SESSION, "msg_0002", "green")
    await state.setMark(SESSION, "msg_0007", "red")
    await state.setMark(OTHER, "msg_0001", "blue")
    expect(state.marks(SESSION)).toEqual({ version: 1, marks: { msg_0002: "green", msg_0007: "red" } })
    expect(disk("marks")).toEqual({ version: 1, sessions: { [`local/${SESSION}`]: { msg_0002: "green", msg_0007: "red" }, [`local/${OTHER}`]: { msg_0001: "blue" } } })
    await state.setMark(SESSION, "msg_0002", undefined)
    await state.setMark(OTHER, "msg_0001", undefined)
    expect(disk("marks")).toEqual({ version: 1, sessions: { [`local/${SESSION}`]: { msg_0007: "red" } } })
  })

  test("a stored book is read as it was saved; anything malformed is left out", () => {
    const { storage } = fakeStorage({ marks: { version: 1, sessions: { [`local/${SESSION}`]: { msg_0003: "purple", "bad id": "red", msg_0004: "pink" }, nokey: { msg_1: "red" } } } })
    expect(createTuiState(storage).marks(SESSION)).toEqual({ version: 1, marks: { msg_0003: "purple" } })
    const { storage: broken } = fakeStorage({ marks: { sessions: "none" } })
    expect(createTuiState(broken).marks(SESSION)).toEqual({ version: 1, marks: {} })
  })

  test("a write over a malformed book keeps what was well-formed", async () => {
    const { storage, disk } = fakeStorage({ marks: { version: 1, sessions: { [`local/${OTHER}`]: { msg_0001: "blue", x: 3 } }, extra: true } })
    await createTuiState(storage).setMark(SESSION, "msg_0002", "orange")
    expect(disk("marks").sessions).toEqual({ [`local/${OTHER}`]: { msg_0001: "blue" }, [`local/${SESSION}`]: { msg_0002: "orange" } })
  })

  test("the same mark again writes nothing", async () => {
    const { storage, writes } = fakeStorage()
    const state = createTuiState(storage)
    await state.setMark(SESSION, "msg_0002", "green")
    await state.setMark(SESSION, "msg_0002", "green")
    await state.setMark(SESSION, "msg_0009", undefined)
    expect(writes).toEqual(["marks"])
  })

  test("prune drops only the marks of messages a complete list no longer has", async () => {
    const { storage, writes } = fakeStorage()
    const state = createTuiState(storage)
    await state.setMark(SESSION, "msg_0002", "green")
    await state.setMark(SESSION, "msg_0007", "red")
    await state.setMark(OTHER, "msg_0001", "blue")
    writes.length = 0
    await state.prune(SESSION, new Set(["msg_0002", "msg_0007", "msg_0009"]))
    expect(writes).toEqual([])
    await state.prune(SESSION, new Set(["msg_0007"]))
    expect(state.marks(SESSION)).toEqual({ version: 1, marks: { msg_0007: "red" } })
    expect(state.marks(OTHER)).toEqual({ version: 1, marks: { msg_0001: "blue" } })
    expect(writes).toEqual(["marks"])
  })

  test("a storage that fails never throws or rejects, and diagnostics names it", async () => {
    const { storage } = fakeStorage()
    const failing: TuiStorage = {
      ...storage,
      store: <Value extends object>(key: string, options: { readonly initial: Value }) => {
        const [value] = storage.store(key, options)
        return [value, () => Promise.reject(new Error("disk full"))] as const
      },
    }
    const state = createTuiState(failing)
    await expect(state.setMark(SESSION, "msg_0002", "green")).resolves.toBeUndefined()
    await expect(state.prune(SESSION, new Set())).resolves.toBeUndefined()
    expect(problems().get("tui.marks")).toBe("Error: failed")
    const throwing: TuiStorage = {
      ...storage,
      store: <Value extends object>(key: string, options: { readonly initial: Value }) => {
        const [value] = storage.store(key, options)
        return [value, () => { throw new Error("boom") }] as const
      },
    }
    await expect(createTuiState(throwing).setMark(SESSION, "msg_0002", "green")).resolves.toBeUndefined()
    // An empty session id keys nothing.
    await expect(createTuiState(storage).setMark("", "msg_0002", "green")).resolves.toBeUndefined()
    expect(createTuiState(storage).marks("")).toEqual({ version: 1, marks: {} })
  })
})

describe("settings and memory", () => {
  test("the grid shows until it is turned off, and the setting is stored", async () => {
    const { storage, disk } = fakeStorage()
    const state = createTuiState(storage)
    expect(state.showGrid()).toBe(true)
    await state.toggleGrid()
    expect(state.showGrid()).toBe(false)
    expect(disk("settings")).toEqual({ showGrid: false })
    await state.toggleGrid()
    expect(state.showGrid()).toBe(true)
    // Anything but `false` stored shows it.
    expect(createTuiState(fakeStorage({ settings: { showGrid: "no" } }).storage).showGrid()).toBe(true)
    expect(createTuiState(fakeStorage({ settings: { showGrid: false } }).storage).showGrid()).toBe(false)
  })

  test("focus is per session; the ★ filter resets it", () => {
    const state = createTuiState(fakeStorage().storage)
    expect(state.focus(SESSION)).toBeUndefined()
    state.setFocus(SESSION, 12)
    expect(state.focus(SESSION)).toBe(12)
    expect(state.focus(OTHER)).toBeUndefined()
    expect(state.onlyMarked()).toBe(false)
    state.toggleOnlyMarked()
    expect(state.onlyMarked()).toBe(true)
    expect(state.focus(SESSION)).toBeUndefined()
    state.setFocus(SESSION, 3)
    state.setFocus(SESSION, undefined)
    expect(state.focus(SESSION)).toBeUndefined()
    // A name the object inherits is no focus.
    expect(state.focus("constructor")).toBeUndefined()
  })
})
