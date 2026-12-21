import { expect, test } from "vitest"
import { demo, demoDays, demoReply } from "../dev/demo.mjs"

// The made-up sessions of the screenshots, one per interface language.
const languages = ["en", "es", "fr", "de", "it", "br", "zh", "ja", "ko"]
const code = (text) => text.match(/`[^`]+`/g) ?? []
const flags = (text) => text.match(/--[a-z][a-z-]*/g) ?? []
const strings = (value) => (typeof value === "string" ? [value] : Object.values(value).flatMap(strings))

test("every language has the sample session and the two-day session", () => {
  expect(Object.keys(demo).sort()).toEqual([...languages].sort())
  expect(Object.keys(demoDays).sort()).toEqual([...languages].sort())
})

test.each(languages)("%s: ten turns, none empty", (language) => {
  const { title, turns } = demo[language]
  expect(title.trim()).not.toBe("")
  expect(turns).toHaveLength(10)
  for (const [question, answer] of turns) {
    expect(question.trim()).not.toBe("")
    expect(answer.trim()).not.toBe("")
  }
})

test.each(languages)("%s: file names, commands, flags and code as in English, turn by turn", (language) => {
  demo.en.turns.forEach(([question, answer], index) => {
    const [translatedQuestion, translatedAnswer] = demo[language].turns[index]
    for (const fragment of [...code(question), ...flags(question)]) expect(translatedQuestion).toContain(fragment)
    for (const fragment of code(answer)) expect(translatedAnswer).toContain(fragment)
  })
  const questions = (days) => [...days.first, ...days.second]
  questions(demoDays.en).forEach((question, index) => {
    const translated = questions(demoDays[language])[index]
    for (const fragment of flags(question)) expect(translated).toContain(fragment)
    for (const fragment of code(demoReply(question))) expect(demoReply(translated)).toContain(fragment)
  })
})

test.each(languages)("%s: the two-day session has three short questions a day, each with a one-sentence reply", (language) => {
  const { title, first, second } = demoDays[language]
  expect(title.trim()).not.toBe("")
  expect(title).not.toBe(demo[language].title)
  expect(first).toHaveLength(3)
  expect(second).toHaveLength(3)
  for (const question of [...first, ...second]) {
    expect(question.trim()).not.toBe("")
    expect(question.length).toBeLessThanOrEqual(80)
    const answer = demoReply(question)
    expect(answer?.trim()).toBeTruthy()
    expect(answer).not.toContain("\n")
  }
})

test("each question gets its own reply, in any language", () => {
  const questions = languages.flatMap((language) => [...demo[language].turns.map(([question]) => question), ...demoDays[language].first, ...demoDays[language].second])
  expect(new Set(questions).size).toBe(questions.length)
  for (const language of languages) for (const [question, answer] of demo[language].turns) expect(demoReply(question)).toBe(answer)
  expect(demoReply("message 1")).toBeUndefined()
})

test("no sample text holds a user's path", () => {
  const texts = [...strings(demo), ...strings(demoDays), ...languages.flatMap((language) => [...demoDays[language].first, ...demoDays[language].second].map(demoReply))]
  for (const text of texts) expect(text).not.toMatch(/\/home\/|\/Users\/|C:\\Users/i)
})
