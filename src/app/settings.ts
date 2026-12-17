// The plugin's two settings, kept in the `settings` store of gui/plugin.toml.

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
