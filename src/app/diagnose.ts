// What works and what does not, for a bug report. No message text and no id but the session's.
import type { Feed } from "../source/feed"
import type { Parts } from "./contributions"
import { guard, problems } from "../guard"

/** The package version, put in by scripts/build.mjs; "dev" when the source runs unbuilt. */
declare const WAYPOINTS_VERSION: string | undefined
const VERSION = typeof WAYPOINTS_VERSION === "string" ? WAYPOINTS_VERSION : "dev"

/** The services Waypoints uses. */
const SERVICES = ["Sessions", "Timeline", "Server", "Store", "I18n", "Menu", "Toast", "Layout", "Dialog", "Composer"] as const

export interface DiagnoseDeps {
  feed: Feed
  parts: Parts
  /** Where the strip goes now. */
  place?: () => string | undefined
}

/** One line per part: services, parts added, the message list, problems, versions. */
export function diagnoseLines(ctx: WindowContext, deps: DiagnoseDeps, t: (key: string) => string): string[] {
  const has = (name: (typeof SERVICES)[number]) => {
    try {
      return ctx.GetService(name as "Timeline") != null
    } catch {
      return false
    }
  }
  const none = t("diagnose.none")
  const state = deps.feed.state()
  // A failure shows its fixed cause word (list, pages, shape, facts, too-many, other), never a server's text.
  const feed = [
    state.status,
    ...(state.status === "idle" ? [] : [state.sessionID]),
    ...(state.status === "ready" ? [String(state.model.count)] : []),
    ...(state.status === "failed" ? [state.cause] : []),
  ]
  const found = [...problems()].map(([part, error]) => `${part}: ${error}`)
  const place = guard("diagnose.place", () => deps.place?.(), undefined)
  const parts = deps.parts.names().map((name) => (name === "rail" && place ? `rail (${place})` : name))
  return [
    `${t("diagnose.services")}: ${SERVICES.map((name) => `${name} ${has(name) ? "✓" : "✗"}`).join(", ")}`,
    `${t("diagnose.slots")}: ${parts.length > 0 ? parts.join(", ") : none}`,
    `${t("diagnose.feed")}: ${feed.join(" · ")}`,
    `${t("diagnose.problems")}: ${found.length > 0 ? found.join(" · ") : none}`,
    `${t("diagnose.version")}: ${VERSION} · contract ${String(ctx.contract)}`,
  ]
}

/** Shows the lines in a dialog, or in a toast when there is no dialog. */
export function showDiagnose(ctx: WindowContext, deps: DiagnoseDeps): Promise<void> | void {
  const i18n = ctx.GetService("I18n")
  const t = (key: string) => i18n.T(key)
  const title = t("diagnose.title")
  const body = diagnoseLines(ctx, deps, t).join("\n")
  let dialog: DialogService | undefined
  try {
    dialog = ctx.GetService("Dialog")
  } catch {
    dialog = undefined
  }
  if (dialog) return dialog.AlertAsync({ title, body })
  ctx.GetService("Toast").Show({ title, description: body, persistent: true })
}
