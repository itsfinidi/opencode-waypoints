import { health, type JumpHost } from "./jump"
import { SEL } from "./selectors"

export type HookState = "ok" | "missing" | "untested"

/** Which of the app's internals Waypoints found, for a bug report after an OpenCode update. */
export interface Diagnosis {
  /** The OpenCode version the report was made on. */
  version: string
  hooks: Record<"timeline" | "rows" | "jumpLink" | "commands" | "numbers", HookState>
}

const attempt = <T>(probe: () => T): T | undefined => {
  try {
    return probe()
  } catch {
    return undefined
  }
}

/**
 * Looks at what is on screen and at how the last jumps went. It runs no command and moves
 * nothing, so the two ways of jumping stay "untested" until a jump has used them.
 */
export function diagnose(host: JumpHost, appVersion: string): Diagnosis {
  const timeline = attempt(() => host.timeline())
  const row = timeline ? attempt(() => timeline.viewport.querySelector(SEL.userRow)) : undefined
  const path = attempt(() => host.path())
  const badge = row ? attempt(() => getComputedStyle(row, "::before").content) : undefined
  return {
    version: appVersion,
    hooks: {
      timeline: timeline ? "ok" : "missing",
      rows: row ? "ok" : "missing",
      jumpLink: typeof path === "string" && path.startsWith("/") ? health.jumpLink : "missing",
      commands: health.commands,
      numbers: !row || badge === undefined ? "untested" : badge !== "none" && badge !== "" && badge !== "normal" ? "ok" : "missing",
    },
  }
}
