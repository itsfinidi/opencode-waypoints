// A fake of the plugin context OpenCode Desktop gives a GUI plugin's window setup.
import { createSignal, type JSX } from "solid-js"
import { vi } from "vitest"
import { messages } from "../../src/i18n"

export function persisted<T>(initial: T, ready = true) {
  const [value, setValue] = createSignal<T>(initial)
  return {
    get value() {
      return value()
    },
    ready: () => ready,
    update(mutate: (draft: T) => void) {
      const draft = structuredClone(value())
      mutate(draft)
      setValue(() => draft)
    },
    set: (next: T) => void setValue(() => next),
  }
}

/** A stored value that has not loaded yet: it has no value, and writes are recorded. */
export function notLoaded() {
  const writes: unknown[] = []
  return {
    value: undefined as any,
    ready: () => false,
    update: (mutate: (draft: any) => void) => void writes.push(mutate),
    set: (next: unknown) => void writes.push(next),
    writes,
  }
}

export function fakeContext(initial: { session?: any; path?: string; marksReady?: boolean }) {
  const added: { token: unknown; item: any; removed: boolean }[] = []
  const [session, setSession] = createSignal<any>(initial.session)
  const [narrow, setNarrow] = createSignal(false)
  const prefs = persisted({ rail: true, numbers: true })
  const marks = new Map<string, ReturnType<typeof persisted<any>>>()
  const en = messages.en as Record<string, string>
  const fill = (text: string, params: Record<string, string | number> = {}) => text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name]))
  const run = vi.fn((_command: string) => true)
  const toast = vi.fn()
  const alert = vi.fn(async (_options: { title: string; description?: string }) => {})
  const ctx = {
    id: "opencode-waypoints",
    app: { name: "opencode", version: "2.5.1", channel: "prod", platform: "desktop", packaged: true },
    add(token: unknown, item: unknown) {
      const entry = { token, item, removed: false }
      added.push(entry)
      return () => void (entry.removed = true)
    },
    stores: {
      prefs,
      marks: (ref: { key: string }) => {
        if (!marks.has(ref.key)) marks.set(ref.key, initial.marksReady === false ? notLoaded() : persisted({ version: 1, marks: {} }))
        return marks.get(ref.key)!
      },
    },
    sessions: { current: () => session(), list: () => [] },
    router: { path: () => initial.path ?? "/server/c2lkZWNhcg/session/ses_1", routing: () => false },
    commands: { run },
    layout: { narrow: () => narrow() },
    locale: { locale: () => "en", direction: () => "ltr" as const },
    t: (key: string, params?: Record<string, string | number>) => fill(en[key] ?? key, params),
    plural: (key: string, count: number) => fill(en[`${key}.${count === 1 ? "one" : "other"}`] ?? key, { count }),
    toast: { show: toast },
    dialogs: { alert },
    ui: {
      SettingsSection: (props: { title: string; children?: JSX.Element }) => <section data-title={props.title}>{props.children}</section>,
      SettingsRow: (props: { id: string; title: string; children?: JSX.Element }) => (
        <div data-row={props.id}>
          <span>{props.title}</span>
          {props.children}
        </div>
      ),
      Switch: (props: { label: string; checked: boolean; onChange(value: boolean): void }) => (
        <input type="checkbox" aria-label={props.label} checked={props.checked} onChange={(event) => props.onChange(event.currentTarget.checked)} />
      ),
    },
  }
  return {
    ctx,
    added,
    of: (token: unknown) => added.filter((entry) => entry.token === token && !entry.removed).map((entry) => entry.item),
    prefs,
    marksOf: (key: string) => ctx.stores.marks({ key }),
    setSession,
    setNarrow,
    run,
    toast,
    alert,
  }
}
