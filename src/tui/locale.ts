// The terminal gives plugins no language, so the part reads the one the system sets for messages.
import { messages, type Lang } from "../i18n"

export type { Lang }

/**
 * The dictionary for the first of `LC_ALL`, `LC_MESSAGES` and `LANG` that is set: `es_ES.UTF-8`
 * is `es`, any Portuguese is `br`, any Chinese `zh`. `C`, `POSIX`, nothing set or a language
 * without a dictionary is English.
 */
export function languageFrom(env: Readonly<Record<string, string | undefined>>): Lang {
  const value = [env.LC_ALL, env.LC_MESSAGES, env.LANG].map((name) => (typeof name === "string" ? name.trim() : "")).find((name) => name !== "")
  if (value === undefined) return "en"
  // "pt_BR.UTF-8@euro" → "pt_br": the language and region, without the encoding and modifier.
  const tag = value.split(/[.@]/)[0]!.toLowerCase().replace("-", "_")
  if (tag === "c" || tag === "posix") return "en"
  const language = tag.split("_")[0]!
  // OpenCode has no European Portuguese dictionary today; use one if it ever comes.
  if (language === "pt") return tag !== "pt_br" && has(language) ? language : "br"
  if (language === "zh") return "zh"
  // `br` is OpenCode's code for Brazilian Portuguese, but in a POSIX locale it is Breton.
  return language !== "br" && has(language) ? language : "en"
}

const has = (code: string): code is Lang => Object.prototype.hasOwnProperty.call(messages, code)
