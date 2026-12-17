// The plugin's window half: the only layer that talks to OpenCode Desktop 2.6.
import plugin = require("@opencode/plugin")

function setup(ctx: WindowContext): void {
  // Nothing may throw into the app. Task 7 replaces this try/catch with `guard`.
  try {
    void ctx
  } catch {
    // Nothing is registered yet, so there is nothing to hide.
  }
}

export = plugin.defineWindow(setup)
