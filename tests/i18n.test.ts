import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()

test("es has exactly the keys of en", () => {
  expect(Object.keys(messages.es).sort()).toEqual(Object.keys(messages.en).sort())
})

test("every placeholder of en appears in es", () => {
  for (const [key, text] of Object.entries(messages.en)) expect(placeholders(messages.es[key as keyof typeof messages.es]), key).toEqual(placeholders(text))
})

test("no text is empty", () => {
  for (const locale of [messages.en, messages.es]) for (const [key, text] of Object.entries(locale)) expect(text.trim(), key).not.toBe("")
})

test("the copy the design fixes is there", () => {
  expect(messages.es["compaction.auto"]).toBe("Contexto compactado automáticamente · {{time}}")
  expect(messages.en["jump.failed"]).toBe("Couldn't go to message {{number}}.")
  expect(messages.es["settings.numbers"]).toBe("Mostrar el número en cada mensaje")
})
