// How the terminal part writes things. Desktop's `Texts` come from the app; the terminal gives
// plugins none, so they are made here from the dictionaries of src/i18n.ts and the engine's Intl.
// Nothing here throws: a language Intl does not know is written in English, a failed number in
// plain digits and a failed date as "".
import type { DateText } from "../dates"
import { messages, type Lang } from "../i18n"
import type { Texts } from "../view/texts"

type Dictionary = Readonly<Record<string, string | undefined>>
/** English, which fills every key, and any other dictionaries by OpenCode's language code. */
export type Dictionaries = { readonly en: Dictionary; readonly [code: string]: Dictionary | undefined }
type Style = Parameters<DateText["date"]>[1]

/** The BCP 47 tag for OpenCode's codes that are not one. */
const TAGS: Readonly<Record<string, string>> = { br: "pt-BR", pt: "pt-PT", zh: "zh-CN" }

const STYLES: Readonly<Record<Style, Intl.DateTimeFormatOptions>> = {
  time: { hour: "numeric", minute: "2-digit" },
  monthDay: { month: "short", day: "numeric" },
  monthDayYear: { month: "short", day: "numeric", year: "numeric" },
  monthDayTime: { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" },
  monthDayYearTime: { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" },
}

/**
 * The `Texts` of language `lang`: its words, falling back to English and then to the key itself;
 * with a number `args.count`, the plural form `key.<category>` the language uses, then `key.other`.
 * `{{name}}` takes `args.name`, a number written the language's way.
 */
export function createTexts(lang: Lang, now: () => number, dictionaries: Dictionaries = messages): Texts {
  const tag = TAGS[lang] ?? lang
  const own = has(dictionaries, lang) ? dictionaries[lang] : undefined
  const english = dictionaries.en

  const numbers = once(() => intl(tag, (locale) => new Intl.NumberFormat(locale)))
  const plurals = once(() => intl(tag, (locale) => new Intl.PluralRules(locale)))
  const englishPlurals = once(() => intl("en", (locale) => new Intl.PluralRules(locale)))
  const relative = once(() => intl(tag, (locale) => new Intl.RelativeTimeFormat(locale, { numeric: "auto" })))
  const dates = new Map<Style, Intl.DateTimeFormat | undefined>()

  const number = (n: number) => {
    try {
      const text = numbers()?.format(n)
      if (typeof text === "string") return text
    } catch {}
    return String(n)
  }

  /** The text of `key` in `dictionary`, by the plural rules of its language when there is a count. */
  const find = (dictionary: Dictionary | undefined, rules: Intl.PluralRules | undefined, key: string, count: unknown) => {
    if (dictionary === undefined) return undefined
    if (typeof count === "number") {
      const plural = word(dictionary, `${key}.${category(rules, count)}`) ?? word(dictionary, `${key}.other`)
      if (plural !== undefined) return plural
    }
    return word(dictionary, key)
  }

  const fill = (text: string, args: Record<string, unknown> | undefined) =>
    text.replace(/\{\{(\w+)\}\}/g, (whole, name: string) => {
      if (args === undefined || !has(args, name)) return whole
      const value = args[name]
      return typeof value === "number" ? number(value) : String(value)
    })

  const date: DateText = {
    date(ms, style) {
      try {
        if (!dates.has(style)) dates.set(style, has(STYLES, style) ? intl(tag, (locale) => new Intl.DateTimeFormat(locale, STYLES[style])) : undefined)
        const text = dates.get(style)?.format(ms)
        return typeof text === "string" ? text : ""
      } catch {
        return ""
      }
    },
    relativeDay(days) {
      try {
        if (!Number.isInteger(days) || days < -1 || days > 1) return null
        const text = relative()?.format(days, "day")
        return typeof text === "string" && text !== "" ? text : null
      } catch {
        return null
      }
    },
  }

  return {
    t(key, args) {
      try {
        const count = args?.count
        const text = find(own, plurals(), key, count) ?? find(english, englishPlurals(), key, count) ?? key
        return fill(text, args)
      } catch {
        return key
      }
    },
    number,
    date,
    now,
  }
}

/** A formatter for `tag`, or for English when the engine does not know `tag`, or none. */
function intl<T>(tag: string, make: (locale: string) => T): T | undefined {
  for (const locale of [tag, "en"]) {
    try {
      return make(locale)
    } catch {}
  }
  return undefined
}

/** `make()` the first time it is asked for, the same value after. */
function once<T>(make: () => T): () => T {
  let made = false
  let value: T
  return () => {
    if (!made) {
      value = make()
      made = true
    }
    return value
  }
}

/** The plural category of `count`; "other" when the rules are missing or fail. */
function category(rules: Intl.PluralRules | undefined, count: number): string {
  try {
    return rules?.select(count) ?? "other"
  } catch {
    return "other"
  }
}

/** The dictionary's own text for `key`; never something inherited, such as "constructor". */
function word(dictionary: Dictionary, key: string): string | undefined {
  const text = has(dictionary, key) ? dictionary[key] : undefined
  return typeof text === "string" ? text : undefined
}

function has(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key)
}
