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

test("no text is empty", () => {
  for (const [locale, dictionary] of Object.entries(messages)) for (const [key, text] of Object.entries(dictionary)) expect(text.trim(), `${locale} ${key}`).not.toBe("")
})

test.each(Object.entries(messages))("%s keeps the plugin's name on its commands and settings", (_locale, dictionary) => {
  const texts = dictionary as Record<string, string>
  expect(texts["settings.title"]).toBe("Waypoints")
  for (const key of ["command.toggle", "command.back", "command.focus", "command.diagnose"]) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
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
