// The mark dialog of a square: the terminal's own select dialog, titled "Message 7", with the
// square's time, first words and attachments as the heading of the five colours and "Remove
// mark". Choosing one writes the mark; the dialog closes itself. Escape changes nothing.
import type { Plugin } from "@opencode/plugin/tui"

type Context = Plugin.Context
import { guardAsync } from "../guard"
import type { MessageID, Model } from "../model/types"
import type { Texts } from "../view/texts"
import { markChoices } from "./dialogs"
import type { TuiState } from "./state"

export function openMarkDialog(context: Context, texts: Texts, state: TuiState, sessionID: string, model: Model, id: MessageID): void {
  guardAsync("tui.mark", async () => {
    const item = model.waypoints.get(id)
    if (item === undefined) return
    const choice = markChoices(texts, item, state.marks(sessionID).marks[id])
    const value = await context.ui.dialog.select({ title: choice.title, options: choice.options, ...(choice.current !== undefined ? { current: choice.current } : {}) })
    if (value === undefined) return
    await state.setMark(sessionID, id, value === "remove" ? undefined : value)
  })
}
