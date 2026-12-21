// The plugin's two settings, kept in the `settings` store of gui/plugin.toml, and their page.
import { shape } from "../source/messages"
import type { Ui } from "../view/ui"
import { relabelled } from "./contributions"
import { guard } from "../guard"

export interface Settings {
  /** Show the strip of numbered squares. */
  strip: boolean
  /** Show "↑ #7" under each reply. */
  numbers: boolean
}

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({ strip: true, numbers: true })

/** The stored value, read as `unknown`: another version of the plugin may have written it. */
export const settingsValue = (store: StoreService): StoreValue<unknown> => store.Value<unknown>("settings", { ...DEFAULT_SETTINGS })

/** The settings as stored; anything that is not a boolean reads as its default. */
export function readSettings(store: StoreService): Settings {
  const stored = settingsValue(store).Get()
  const value = typeof stored === "object" && stored !== null ? (stored as Record<string, unknown>) : {}
  return {
    strip: typeof value.strip === "boolean" ? value.strip : DEFAULT_SETTINGS.strip,
    numbers: typeof value.numbers === "boolean" ? value.numbers : DEFAULT_SETTINGS.numbers,
  }
}

/**
 * Changes some settings. What is stored is read first, so the other switch and anything another
 * version of the plugin keeps there stay as they are.
 */
export function writeSettings(store: StoreService, patch: Partial<Settings>): void {
  const value = settingsValue(store)
  const stored = value.Get()
  const kept = typeof stored === "object" && stored !== null && !Array.isArray(stored) ? (stored as Record<string, unknown>) : {}
  value.Set({ ...kept, ...readSettings(store), ...patch })
}

/** The two switches, by setting: the search id of the row and the key of its label. */
const ROWS = [
  { name: "strip", id: "waypoints.strip", label: "settings.rail" },
  { name: "numbers", id: "waypoints.numbers", label: "settings.numbers" },
] as const

/**
 * The plugin's own page in Settings, "Waypoints", with the two switches. A switch writes the
 * store at once; the strip and the footer redraw from it.
 */
export function addSettingsPage(ctx: WindowContext, ui: Ui): void {
  const store = ctx.GetService("Store")
  const i18n = ctx.GetService("I18n")
  // A change from another window, or from a command, redraws the page too.
  const changed = ctx.CreateSignal()
  settingsValue(store).Changed.Connect(() => guard("settings.changed", () => changed.Fire(), undefined))
  const flip = (name: keyof Settings, event: unknown) =>
    guard(
      "settings.switch",
      () => {
        const checked = shape(event)?.checked
        writeSettings(store, { [name]: typeof checked === "boolean" ? checked : !readSettings(store)[name] })
      },
      undefined,
    )
  relabelled("settings", i18n, (into) =>
    into.push(
      ctx.AddSettingsPage({
        id: "waypoints",
        title: i18n.T("settings.title"),
        entries: ROWS.map((row) => ({ id: row.id, title: i18n.T(row.label) })),
        render: () =>
          guard(
            "settings.render",
            () => {
              const now = readSettings(store)
              return ui.settingsList(
                { key: "settings" },
                ROWS.map((row) =>
                  ui.settingsRow(
                    { key: `row:${row.name}`, id: row.id, title: i18n.T(row.label) },
                    ui.switch({ key: row.name, checked: now[row.name], label: i18n.T(row.label), onChange: (event) => flip(row.name, event) }),
                  ),
                ),
              )
            },
            null,
          ),
      }),
    ),
  )
}
