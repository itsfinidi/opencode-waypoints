// What this window added to the app, for `diagnose`, and contributions whose titles follow the language.
import { guard } from "../guard"

export interface Parts {
  /** The parts added without an error, in the order they were added. */
  names(): readonly string[]
  /** Runs `add` under `guard`; the part counts as added only when it does not throw. */
  add(name: string, add: () => void): void
}

export function createParts(): Parts {
  const added = new Set<string>()
  return {
    names: () => [...added],
    add: (name, add) =>
      guard(
        name,
        () => {
          add()
          added.add(name)
        },
        undefined,
      ),
  }
}

/**
 * Adds the contributions `add` pushes into its list, and adds them again, withdrawn first, every
 * time the language changes: a command's, a menu item's or a settings entry's title is fixed
 * when it is added. A failure is recorded under `name`.
 */
export function relabelled(name: string, i18n: I18nService, add: (into: Contribution[]) => void): void {
  const live: Contribution[] = []
  const again = () => {
    for (const contribution of live.splice(0)) guard(name, () => contribution.Withdraw(), undefined)
    add(live)
  }
  i18n.Changed.Connect(() => guard(name, again, undefined))
  add(live)
}
