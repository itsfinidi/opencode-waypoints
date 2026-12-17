// The plugin's window half: the only layer that talks to OpenCode Desktop 2.6.
import plugin = require("@opencode/plugin")
import { guard } from "./guard"

function setup(ctx: WindowContext): void {
  // Nothing may throw into the app: a part that fails is left out and `diagnose` names it.
  guard(
    "setup",
    () => {
      void ctx
    },
    undefined,
  )
}

export = plugin.defineWindow(setup)
