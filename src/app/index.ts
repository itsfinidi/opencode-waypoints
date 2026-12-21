// The plugin's window half: the only layer that talks to OpenCode Desktop 2.6.
import plugin = require("@opencode/plugin")
import ui = require("@opencode/ui")
import { guard } from "../guard"
import { startWindow } from "./window"

// Nothing may throw into the app: a part that fails is left out and `diagnose` names it.
export = plugin.defineWindow((ctx) => guard("setup", () => startWindow(ctx, { ui, task }), undefined))
