import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()
const others = Object.entries(messages).filter(([locale]) => locale !== "en") as [string, Record<string, string>][]

test.each(others)("%s has exactly the keys of en", (_locale, dictionary) => {
  expect(Object.keys(dictionary).sort()).toEqual(Object.keys(messages.en).sort())
})

test.each(others)("%s keeps every placeholder of en", (_locale, dictionary) => {
  for (const [key, text] of Object.entries(messages.en)) expect(placeholders(dictionary[key]!), key).toEqual(placeholders(text))
})

test.each(others)("%s writes the terminal's texts in its own words", (locale, dictionary) => {
  // The terminal's texts were English-only until 0.6; each language has its own now. The header is
  // the plugin's name and a number, and two texts are the ones Desktop already shows in that language.
  const shared = { "tui.mark.title": "square.label", "tui.command.back": "command.back" }
  const same = ["tui.title", "tui.count", "tui.loading", ...Object.keys(shared)]
  for (const key of Object.keys(messages.en).filter((key) => key.startsWith("tui.") && !same.includes(key))) expect(dictionary[key], `${locale} ${key}`).not.toBe((messages.en as Record<string, string>)[key])
  for (const [key, desktop] of Object.entries(shared)) expect(dictionary[key], `${locale} ${key}`).toBe(dictionary[desktop])
})

test("the terminal's own command keeps the name the terminal shows", () => {
  // OpenCode's terminal is in English: its "Jump to message" is quoted as it reads there.
  for (const [locale, dictionary] of Object.entries(messages)) expect(dictionary["tui.jump.timeline"], locale).toContain("Jump to message")
})

test("no text is empty", () => {
  for (const [locale, dictionary] of Object.entries(messages)) for (const [key, text] of Object.entries(dictionary)) expect(text.trim(), `${locale} ${key}`).not.toBe("")
})

test.each(Object.entries(messages))("%s keeps the plugin's name on its commands and settings", (_locale, dictionary) => {
  const texts = dictionary as Record<string, string>
  expect(texts["settings.title"]).toBe("Waypoints")
  for (const key of ["command.toggle", "command.back", "command.focus", "command.diagnose"]) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
  for (const key of ["tui.command.jump", "tui.command.mark", "tui.command.toggle", "tui.command.back"]) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
  expect(texts["tui.title"]).toBe("Waypoints")
  expect(texts["tui.count"]).toMatch(/^Waypoints · \{\{count\}\}$/)
  expect(texts["tui.loading"]).toBe("Waypoints · …")
})

test("the copy the design fixes is there", () => {
  expect(messages.es["compaction.auto"]).toBe("Contexto compactado automáticamente · {{time}}")
  expect(messages.en["jump.failed"]).toBe("Couldn't go to message {{number}}.")
  expect(messages.es["settings.numbers"]).toBe("Mostrar el número en cada mensaje")
})

const ADDED = ["footer.answer", "menu.number", "mark.submenu", "menu.mark.red", "menu.mark.orange", "menu.mark.green", "menu.mark.blue", "menu.mark.purple", "command.focus", "diagnose.title", "diagnose.services", "diagnose.slots", "diagnose.feed", "diagnose.problems", "diagnose.none", "diagnose.version"]

test.each(Object.entries(messages))("%s has every key the 2.6 strip, menu and diagnostics add", (_locale, dictionary) => {
  for (const key of ADDED) expect((dictionary as Record<string, string>)[key], key).toBeTruthy()
})

test("the reply footer and the menu row show the number the strip shows", () => {
  for (const [locale, dictionary] of Object.entries(messages)) {
    expect(dictionary["footer.answer"], locale).toBe("↑ #{{number}}")
    expect(dictionary["menu.number"], locale).toContain("#{{number}}")
  }
})

test("a marked square's name starts like an unmarked one's and is different for each colour", () => {
  const colors = ["red", "orange", "green", "blue", "purple"]
  for (const [locale, dictionary] of Object.entries(messages)) {
    const texts = dictionary as Record<string, string>
    const labels = colors.map((color) => texts[`square.label.${color}`])
    for (const label of labels) expect(label?.startsWith(texts["square.label"]!), `${locale}: ${label}`).toBe(true)
    expect(new Set([texts["square.label"], ...labels]).size, locale).toBe(colors.length + 1)
  }
})

test("a named mark's texts say which message and how long, and end the square's name with the name", () => {
  for (const [locale, dictionary] of Object.entries(messages)) {
    expect(dictionary["name.title"], locale).toContain(dictionary["menu.number"])
    expect(dictionary["name.add"], locale).not.toBe(dictionary["name.change"])
    expect(dictionary["square.named"], locale).toMatch(/^\{\{square\}\}.+\{\{name\}\}$/)
  }
})

test("the two parts of the preview have distinct labels in every locale", () => {
  for (const dictionary of Object.values(messages)) {
    expect(dictionary["preview.user"]).toBeTruthy()
    expect(dictionary["preview.reply"]).toBeTruthy()
    expect(dictionary["preview.user"]).not.toBe(dictionary["preview.reply"])
  }
})
