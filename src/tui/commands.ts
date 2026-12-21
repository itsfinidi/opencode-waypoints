// The terminal's Waypoints commands (`/wp`, `/wp-mark`, the palette's) stay enabled while the
// plugin is loaded, even when its part can't run: a disabled slash command is no longer the
// plugin's, and `/wp 7` + Enter would go to the agent as a message. So a command whose part can't
// run only shows a toast that points to Waypoints: diagnostics.
import { guard } from "../guard"

/**
 * Runs `run` with the live part, or, when there is none, only `unavailable` (the toast). Failures
 * are recorded under `name`. Never throws or rejects.
 */
export async function whenLive<L>(live: () => L | undefined, name: string, run: (live: L) => unknown, unavailable: () => unknown): Promise<void> {
  const part = guard(name, live, undefined)
  if (part === undefined) {
    guard(name, unavailable, undefined)
    return
  }
  await guard(name, async () => void (await run(part)), Promise.resolve())
}
