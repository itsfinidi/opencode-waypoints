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
  for (const key of ["command.toggle", "command.back", "command.diagnose"]) expect(texts[key], key).toMatch(/^Waypoints[:：]/)
})

test("the copy the design fixes is there", () => {
  expect(messages.es["compaction.auto"]).toBe("Contexto compactado automáticamente · {{time}}")
  expect(messages.en["jump.failed"]).toBe("Couldn't go to message {{number}}.")
  expect(messages.es["settings.numbers"]).toBe("Mostrar el número en cada mensaje")
})
