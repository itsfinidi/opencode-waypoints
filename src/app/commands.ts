// The palette's commands. None has a default keybind; the user can bind them in Settings.
import { relabelled } from "./contributions"
import { guard, guardAsync } from "../guard"
import type { Rail } from "./rail"
import { readSettings, writeSettings } from "./settings"

export interface CommandDeps {
  store: StoreService
  /** The strip, when it could be added. */
  rail: Rail | undefined
  diagnose(): unknown
}

export function addCommands(ctx: WindowContext, deps: CommandDeps): void {
  const { store, rail } = deps
  const i18n = ctx.GetService("I18n")
  relabelled("commands", i18n, (into) => {
    into.push(
      ctx.AddCommand({
        id: "toggle",
        title: i18n.T("command.toggle"),
        run: () => guard("command.toggle", () => writeSettings(store, { strip: !readSettings(store).strip }), undefined),
      }),
    )
    into.push(ctx.AddCommand({ id: "back", title: i18n.T("command.back"), requiresSession: true, run: () => guard("command.back", () => rail?.back(), undefined) }))
    into.push(ctx.AddCommand({ id: "focus", title: i18n.T("command.focus"), requiresSession: true, run: () => guard("command.focus", () => rail?.focus(), undefined) }))
    into.push(ctx.AddCommand({ id: "diagnose", title: i18n.T("command.diagnose"), run: () => guardAsync("command.diagnose", deps.diagnose) }))
  })
}
