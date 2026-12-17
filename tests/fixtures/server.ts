// A fake of the parts of an OpenCode server that Waypoints reads.
import type { ListInput } from "../../src/source/messages"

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
