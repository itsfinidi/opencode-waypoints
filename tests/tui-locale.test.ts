import { expect, test } from "vitest"
import { languageFrom } from "../src/tui/locale"

test.each([
  [{ LANG: "es_ES.UTF-8" }, "es"],
  [{ LC_ALL: "pt_BR.UTF-8", LANG: "en_US" }, "br"],
  [{ LANG: "zh_CN.UTF-8" }, "zh"],
  [{ LANG: "C" }, "en"],
  [{}, "en"],
  [{ LANG: "xx_YY" }, "en"],
  [{ LC_ALL: "", LANG: "ja_JP.UTF-8" }, "ja"],
] as const)("languageFrom(%j) is %s", (env, lang) => {
  expect(languageFrom(env)).toBe(lang)
})

test("LC_ALL comes before LC_MESSAGES, which comes before LANG", () => {
  expect(languageFrom({ LC_ALL: "fr_FR.UTF-8", LC_MESSAGES: "de_DE.UTF-8", LANG: "it_IT.UTF-8" })).toBe("fr")
  expect(languageFrom({ LC_MESSAGES: "de_DE.UTF-8", LANG: "it_IT.UTF-8" })).toBe("de")
  expect(languageFrom({ LC_ALL: "  ", LC_MESSAGES: undefined, LANG: "ko_KR.UTF-8" })).toBe("ko")
})

test("C and POSIX, with or without an encoding, are English", () => {
  for (const LANG of ["C", "C.UTF-8", "POSIX", "c.utf8"]) expect(languageFrom({ LANG }), LANG).toBe("en")
})

test("every Portuguese is the Brazilian dictionary, the only one there is", () => {
  for (const LANG of ["pt_BR", "pt_PT.UTF-8", "pt", "pt-BR"]) expect(languageFrom({ LANG }), LANG).toBe("br")
})

test("Chinese of any region is the Simplified Chinese dictionary", () => {
  for (const LANG of ["zh_TW.UTF-8", "zh_HK", "zh"]) expect(languageFrom({ LANG }), LANG).toBe("zh")
})

test("a bare code, a modifier or upper case still finds the dictionary", () => {
  expect(languageFrom({ LANG: "de" })).toBe("de")
  expect(languageFrom({ LANG: "ca_ES@valencia" })).toBe("en")
  expect(languageFrom({ LANG: "it_IT@euro" })).toBe("it")
  expect(languageFrom({ LANG: "ES_es.UTF-8" })).toBe("es")
})

test("Breton is not OpenCode's code br for Brazilian Portuguese", () => {
  expect(languageFrom({ LANG: "br_FR.UTF-8" })).toBe("en")
})
