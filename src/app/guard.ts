// Nothing may throw or reject into the app. Every callback the app calls goes through `guard`
// or `guardAsync`: a failure gives the fallback and is kept, by part, for `diagnose`.

/** The longest error text kept for a part. */
const MAX_TEXT = 200

const recorded = new Map<string, string>()

/** What went wrong, by part: the last error of each, as text. Never message text. */
export function problems(): ReadonlyMap<string, string> {
  return new Map(recorded)
}

/** Runs `fn`; when it throws, records the error under `name` and returns `fallback`. Never throws. */
export function guard<T>(name: string, fn: () => T, fallback: T): T {
  try {
    return fn()
  } catch (error) {
    record(name, error)
    return fallback
  }
}

/** Starts `fn` and does not wait for it. A throw or a rejection is recorded under `name`. Never throws or rejects. */
export function guardAsync(name: string, fn: () => unknown): void {
  try {
    const result = fn()
    if (isThenable(result)) result.then(undefined, (error: unknown) => record(name, error))
  } catch (error) {
    record(name, error)
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  try {
    return (typeof value === "object" || typeof value === "function") && value !== null && typeof (value as { then?: unknown }).then === "function"
  } catch {
    return false
  }
}

function record(name: string, error: unknown): void {
  try {
    recorded.set(name, describe(error).slice(0, MAX_TEXT))
  } catch {
    // Even the record must not throw. A part that fails this way still gave its fallback.
  }
}

/** The error's own message, or the thrown value as text; a fixed word when it cannot be read. */
function describe(error: unknown): string {
  try {
    if (error instanceof Error) return error.message || error.name
    return String(error)
  } catch {
    return "unreadable error"
  }
}
