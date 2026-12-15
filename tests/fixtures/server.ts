// A fake of the parts of an OpenCode server that Waypoints reads.
import { createSignal } from "solid-js"
import type { ListInput } from "../../src/source/fetch"

export const user = (id: string, created: number, text = id, extra: Record<string, unknown> = {}) => ({ id, type: "user", time: { created }, text, ...extra })
export const assistant = (id: string, created: number) => ({ id, type: "assistant", time: { created }, content: [{ type: "text", text: "ok" }] })
export const compaction = (id: string, created: number, status = "completed", reason = "auto") => ({ id, type: "compaction", time: { created }, status, reason, summary: "" })

/** Serves a transcript the way the server does: newest first, pages of `limit`, an opaque cursor. */
export function pagedLister(messages: () => readonly { id: string; type: string }[]) {
  const calls: { input: ListInput; signal?: AbortSignal }[] = []
  return {
    calls,
    async list(input: ListInput, options?: { signal?: AbortSignal }) {
      calls.push({ input, signal: options?.signal })
      options?.signal?.throwIfAborted()
      const all = messages().filter((message) => message.type === input.type).toReversed()
      const start = input.cursor ? Number(input.cursor) : 0
      const data = all.slice(start, start + input.limit)
      return { data, cursor: data.length ? { next: String(start + data.length) } : {} }
    },
  }
}

export interface FakeSession {
  session: any
  calls: { input: ListInput; signal?: AbortSignal }[]
  setLive(messages: any[]): void
  setPending(items: any[]): void
  setInfo(info: Record<string, unknown>): void
  setConnected(value: boolean): void
  setMore(value: boolean): void
  emit(type: string, data: Record<string, unknown>): void
}

/** A mounted session whose server answers from `transcript`, with the newest `window` messages loaded in the app. */
export function fakeSession(id: string, transcript: any[], options: { window?: number; lister?: { list: (input: ListInput, options?: { signal?: AbortSignal }) => Promise<any> } } = {}): FakeSession {
  const window = options.window ?? transcript.length
  const [live, setLive] = createSignal<any[]>(transcript.slice(-window))
  const [more, setMore] = createSignal(window < transcript.length)
  const [pending, setPending] = createSignal<any[]>([])
  const [info, setInfo] = createSignal<Record<string, unknown>>({ id })
  const [connected, setConnected] = createSignal(true)
  const handlers = new Map<string, Set<(event: any) => void>>()
  const paged = pagedLister(() => transcript)
  const lister = options.lister ?? paged
  const calls = paged.calls
  const session = {
    key: `sidecar\n${id}`,
    id,
    server: {
      get connected() {
        return connected()
      },
      client: {
        message: {
          list: (input: ListInput, requestOptions?: { signal?: AbortSignal }) => {
            if (lister !== paged) calls.push({ input, signal: requestOptions?.signal })
            return lister.list(input, requestOptions)
          },
        },
      },
      data: {
        session: {
          get: () => info(),
          message: {
            list: () => live(),
            get: (_sessionID: string, messageID: string) => live().find((message) => message.id === messageID),
            sync: async () => {},
            more: () => more(),
            loadMore: async () => {},
          },
          pending: { list: () => pending() },
        },
        on(type: string, handler: (event: any) => void) {
          if (!handlers.has(type)) handlers.set(type, new Set())
          handlers.get(type)!.add(handler)
          return () => handlers.get(type)!.delete(handler)
        },
      },
    },
  }
  return {
    session,
    calls,
    setLive,
    setPending,
    setInfo,
    setConnected,
    setMore,
    emit: (type, data) => handlers.get(type)?.forEach((handler) => handler({ type, data })),
  }
}

/** Lets pending promise callbacks and Solid effects run. */
export const settle = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve()
}
