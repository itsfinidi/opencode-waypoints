import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()
const others = Object.entries(messages).filter(([locale]) => locale !== "en") as [string, Record<string, string>][]

// PENDING TRANSLATION (plan Task 8 removes this): the terminal's texts are English-only for now;
// English fills them in every language. A language either has none of them or all of them.
const pending = (key: string) => key.startsWith("tui.")
const pendingKeys = Object.keys(messages.en).filter(pending).sort()

test("the terminal's texts are the only ones pending translation", () => {
  expect(pendingKeys.length).toBeGreaterThan(0)
  for (const [locale, dictionary] of others) {
    const has = Object.keys(dictionary).filter(pending).sort()
    expect(has.length === 0 || has.join() === pendingKeys.join(), locale).toBe(true)
  }
})

test.each(others)("%s has exactly the keys of en", (_locale, dictionary) => {
  const translated = Object.keys(dictionary).some(pending)
  const expected = Object.keys(messages.en).filter((key) => translated || !pending(key))
  expect(Object.keys(dictionary).sort()).toEqual(expected.sort())
})

test.each(others)("%s keeps every placeholder of en", (_locale, dictionary) => {
  for (const [key, text] of Object.entries(messages.en)) {
    if (pending(key) && dictionary[key] === undefined) continue
    expect(placeholders(dictionary[key]!), key).toEqual(placeholders(text))
  }
})

test("no text is empty", () => {
  for (const [locale, dictionary] of Object.entries(messages)) for (const [key, text] of Object.entries(dictionary)) expect(text.trim(), `${locale} ${key}`).not.toBe("")
})

test.each(Object.entries(messages))("%s keeps the plugin's name on its commands and settings", (_locale, dictionary) => {
  const texts = dictionary as Record<string, string>
  expect(texts["settings.title"]).toBe("Waypoints")
  for (const key of ["command.toggle", "command.back", "command.focus", "command.diagnose"]) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
  for (const key of ["tui.command.jump", "tui.command.mark", "tui.command.toggle", "tui.command.back"]) if (texts[key] !== undefined) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
  expect(messages.en["tui.title"]).toBe("Waypoints")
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

test("the two parts of the preview have distinct labels in every locale", () => {
  for (const dictionary of Object.values(messages)) {
    expect(dictionary["preview.user"]).toBeTruthy()
    expect(dictionary["preview.reply"]).toBeTruthy()
    expect(dictionary["preview.user"]).not.toBe(dictionary["preview.reply"])
  }
})
