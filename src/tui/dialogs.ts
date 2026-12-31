// What the terminal part's dialogs say: the mark dialog of a square and Waypoints: diagnostics.
import { MARK_COLORS, type MarkColor } from "../model/marks"
import type { FeedState } from "../source/feed"
import { formatTime } from "../dates"
import { squareHelp, type Texts, type Waypoint } from "../view/texts"

export type MarkChoice = MarkColor | "remove"

export interface MarkChoices {
  title: string
  options: { title: string; value: MarkChoice; category: string }[]
  current: MarkChoice | undefined
}

/**
 * The mark dialog of a waypoint: "Message 7" as the title, then the five colours and "Remove
 * mark" under one heading with its time, first words and attachments (the square's own help).
 * The message's text goes only into that heading.
 */
export function markChoices(texts: Texts, item: Waypoint, current: MarkColor | undefined): MarkChoices {
  const help = squareHelp(texts, item).replace(/\n/g, " · ")
  const choices: MarkChoice[] = [...MARK_COLORS, "remove"]
  return {
    title: texts.t("tui.mark.title", { number: texts.number(item.number) }),
    options: choices.map((value) => ({ title: texts.t(`mark.${value}`), value, category: help })),
    current,
  }
}

/** The messages `/wp` found for some words, as rows of the terminal's select dialog. */
export function findChoices(texts: Texts, found: readonly Waypoint[]): { title: string; value: string; footer: string }[] {
  return found.map((item) => ({ title: `${texts.number(item.number)}  ${item.preview}`, value: item.id, footer: formatTime(texts.date, item.created, texts.now()) }))
}

export interface Diagnosis {
  /** This package's version, and the terminal's. */
  version: string
  terminal: string
  /** What the terminal lacks (`missingApi`). */
  missing: readonly string[]
  feed: FeedState
  problems: ReadonlyMap<string, string>
  /** The parts the plugin added, as diagnostics names them. */
  parts: readonly string[]
}

/** One line per part, as Desktop's diagnostics has them. No message text, no id but the session's. */
export function diagnoseLines(texts: Pick<Texts, "t">, diagnosis: Diagnosis): string[] {
  const { t } = texts
  const none = t("diagnose.none")
  const state = diagnosis.feed
  // A failure shows its fixed cause word (list, pages, shape, facts, too-many, other), never a server's text.
  const feed = [
    state.status,
    ...(state.status === "idle" ? [] : [state.sessionID]),
    ...(state.status === "ready" ? [String(state.model.count)] : []),
    ...(state.status === "failed" ? [state.cause] : []),
  ]
  const found = [...diagnosis.problems].map(([part, error]) => `${part}: ${error}`)
  return [
    `${t("diagnose.version")}: ${diagnosis.version} · OpenCode ${diagnosis.terminal}`,
    ...(diagnosis.missing.length > 0 ? [t("tui.diagnose.missing", { what: diagnosis.missing.join(", ") })] : []),
    `${t("diagnose.slots")}: ${diagnosis.parts.length > 0 ? diagnosis.parts.join(", ") : none}`,
    `${t("diagnose.feed")}: ${feed.join(" · ")}`,
    `${t("diagnose.problems")}: ${found.length > 0 ? found.join(" · ") : none}`,
  ]
}
