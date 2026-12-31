import { describe, expect, test } from "vitest"
import { buildModel } from "../src/model/build"
import { diagnoseLines, markChoices } from "../src/tui/dialogs"
import { createTexts } from "../src/tui/texts"

const NOW = new Date(2026, 11, 21, 18, 0).getTime()
const texts = createTexts("en", () => NOW)
const SESSION = "ses_sample0000000000000000"

function waypoint(text: string, files = 0) {
  const model = buildModel({ users: [{ id: "msg_0007", created: new Date(2026, 11, 21, 16, 37).getTime(), text, files }], compactions: [], pending: [], child: false })
  return model.waypoints.get("msg_0007")!
}

describe("markChoices", () => {
  test("the number, its time and first words, then the five colours and remove", () => {
    const choice = markChoices(texts, { ...waypoint("Sample question about the build"), number: 7 }, undefined)
    expect(choice.title).toBe("Message 7")
    const help = choice.options[0]!.category
    expect(help).toMatch(/^#7 · .*4:37.* — Sample question about the build$/)
    expect(choice.options.map((option) => [option.title, option.value])).toEqual([
      ["Red", "red"],
      ["Orange", "orange"],
      ["Green", "green"],
      ["Blue", "blue"],
      ["Purple", "purple"],
      ["Remove mark", "remove"],
    ])
    for (const option of choice.options) expect(option.category).toBe(help)
    expect(choice.current).toBeUndefined()
  })

  test("the current colour is selected, and attachments are counted on the same header", () => {
    const choice = markChoices(texts, { ...waypoint("", 2), number: 7 }, "blue")
    expect(choice.current).toBe("blue")
    expect(choice.options[0]!.category).toMatch(/^#7 · .*4:37.* · 2 attachments$/)
  })

  test("in the language of the terminal", () => {
    const choice = markChoices(createTexts("es", () => NOW), { ...waypoint("hola"), number: 7 }, undefined)
    expect(choice.options.map((option) => option.title)).toEqual(["Rojo", "Naranja", "Verde", "Azul", "Morado", "Quitar marca"])
  })
})

describe("diagnoseLines", () => {
  const base = { version: "0.6.0", terminal: "2.6.6", missing: [] as string[], feed: { status: "idle" } as const, problems: new Map<string, string>(), parts: [] as string[] }

  test("everything fine", () => {
    expect(diagnoseLines(texts, base)).toEqual(["Version: 0.6.0 · OpenCode 2.6.6", "Parts added: None", "Message list: idle", "Problems: None"])
  })

  test("names what is missing, the feed's state and the problems, never message text", () => {
    const model = buildModel({ users: [{ id: "msg_0001", created: NOW, text: "Secret sample text", files: 0 }], compactions: [], pending: [], child: false })
    const ready = diagnoseLines(texts, {
      ...base,
      missing: ["client.message.list", "data.on"],
      feed: { status: "ready", sessionID: SESSION, model, existing: new Set(), prunes: false, loadedAt: NOW },
      problems: new Map([["tui.grid", "TypeError: failed"]]),
      parts: ["sidebar.content 36×40", "commands"],
    })
    expect(ready).toEqual([
      "Version: 0.6.0 · OpenCode 2.6.6",
      "This terminal lacks client.message.list, data.on. Waypoints needs OpenCode 2.6.6 or later.",
      "Parts added: sidebar.content 36×40, commands",
      `Message list: ready · ${SESSION} · 1`,
      "Problems: tui.grid: TypeError: failed",
    ])
    expect(ready.join("\n")).not.toContain("Secret")
    const failed = diagnoseLines(texts, { ...base, feed: { status: "failed", sessionID: SESSION, cause: "list", retryIn: 2 } })
    expect(failed[2]).toBe(`Message list: failed · ${SESSION} · list`)
  })
})
