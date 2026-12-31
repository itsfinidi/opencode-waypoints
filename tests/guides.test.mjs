import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
// Whether npm has the package's version. True: the guides lead with `opencode plugin add
// opencode-waypoints`. Set it to false on a release branch whose version reaches GitHub before npm;
// then the guides lead with the GitHub tag and must not offer that line, which would install the
// older version.
const npmHasVersion = true
// Guide → the interface dictionary its reader sees. OpenCode has no European Portuguese
// interface, so that guide quotes the Brazilian labels.
const guides = { "": "en", es: "es", fr: "fr", de: "de", it: "it", pt: "br", br: "br", zh: "zh", ja: "ja", ko: "ko" }
// The app's own names for the places the guides point to, read in OpenCode Desktop 2.6.1 with
// `node dev/screenshots.mjs --labels` (the app in each language through LANG).
const app = {
  en: { settings: "Settings", shortcuts: "Shortcuts" },
  es: { settings: "Ajustes", shortcuts: "Atajos" },
  fr: { settings: "Paramètres", shortcuts: "Raccourcis" },
  de: { settings: "Einstellungen", shortcuts: "Tastenkombinationen" },
  it: { settings: "Impostazioni", shortcuts: "Scorciatoie" },
  br: { settings: "Configurações", shortcuts: "Atalhos" },
  zh: { settings: "设置", shortcuts: "快捷键" },
  ja: { settings: "設定", shortcuts: "ショートカット" },
  ko: { settings: "설정", shortcuts: "단축키" },
}
// The time the guides quote under a reply, as the app writes it in each language: English and
// Korean use a 12-hour clock, every other locale 16:37. A literal sample, not derived from Intl.
const times = { en: "4:37 PM", es: "16:37", fr: "16:37", de: "16:37", it: "16:37", br: "16:37", zh: "16:37", ja: "16:37", ko: "오후 4:37" }
// Guide → the folder of its pictures, taken in the app in that language. The European Portuguese
// guide shows the Brazilian interface, like its labels.
const pictures = { "": "en", es: "es", fr: "fr", de: "de", it: "it", pt: "br", br: "br", zh: "zh", ja: "ja", ko: "ko" }
// The pictures of OpenCode Desktop, and the terminal's (dev/tui/demo.mjs).
const views = ["hero-dark", "hero-light", "jump", "preview", "marks", "time", "reuse", "remember", "days", "terminal"]
const file = (code) => (code ? `README.${code}.md` : "README.md")
const text = (code) => readFileSync(join(root, file(code)), "utf8")
const english = text("")

const fences = (guide) => [...guide.matchAll(/^ *```[a-z]*\n([\s\S]*?)^ *```/gm)].map((match) => match[1])
const targets = (guide) => [...guide.matchAll(/\]\(([^)\s]+)\)|(?:href|src|srcset)="([^"]+)"/g)].map((match) => match[1] ?? match[2])
const shape = (guide) => guide.split("\n").map((line) => (/^#{1,6} /.test(line) ? line.match(/^#+/)[0] : /^\s*- /.test(line) ? "-" : /^\s*\d+\. /.test(line) ? "1." : /^\s*\|/.test(line) ? "|" : /^\s*```/.test(line) ? "```" : line.trim() === "" ? "" : "p"))
const header = (guide) => guide.slice(0, guide.indexOf("\n---\n")).split("\n").filter((line) => !line.startsWith('<p align="center"><strong>'))
/** The text under the guide's `n`th `## ` heading (1: install, 2: use, 3: the terminal, 4: the project). */
const section = (guide, n) => guide.split(/^## /m)[n] ?? ""

test.each(Object.keys(guides))("guide %s exists and has the shape of the English one", (code) => {
  expect(existsSync(join(root, file(code)))).toBe(true)
  expect(shape(text(code))).toEqual(shape(english))
})

test.each(Object.keys(guides))("guide %s keeps the header, the language links, the commands and the link targets", (code) => {
  const guide = text(code)
  expect(header(guide)).toEqual(header(english))
  expect(fences(guide)).toEqual(fences(english))
  // Each guide shows its own pictures; everything else points to the same places.
  const same = (list) => list.map((target) => target.replace(`docs/screenshots/${pictures[code]}/`, "docs/screenshots/en/"))
  expect(same(targets(guide))).toEqual(targets(english))
  expect(guide.match(/<p align="center"><strong>(.+)<\/strong><\/p>/)?.[1]?.length).toBeGreaterThan(10)
})

test("every relative link of the guides leads to a file in the repository", () => {
  for (const code of Object.keys(guides))
    for (const target of targets(text(code))) {
      if (/^(https?:|#)/.test(target)) continue
      expect(existsSync(join(root, target.split("#")[0])), `${file(code)}: ${target}`).toBe(true)
    }
})

test.each(Object.keys(guides))("guide %s shows every picture of its own language, and each one exists", (code) => {
  const shown = targets(text(code)).filter((target) => target.startsWith("docs/screenshots/"))
  expect(shown.sort()).toEqual(views.map((view) => `docs/screenshots/${pictures[code]}/${view}.png`).sort())
  for (const target of shown) expect(existsSync(join(root, target)), `${file(code)}: ${target}`).toBe(true)
})

test.each(Object.entries(guides))("guide %s quotes the interface as its reader sees it (%s)", (code, locale) => {
  const guide = text(code)
  const ui = messages[locale]
  const keys = ["settings.rail", "settings.numbers", "command.toggle", "command.back", "command.focus", "command.diagnose", "mark.submenu", "mark.remove", "name.add", "name.change", "menu.mark.red", "menu.reuse", "menu.reuse.files", "command.find", "command.remember"]
  for (const key of keys) expect(guide, key).toContain(`**${ui[key]}**`)
  expect(guide, "menu.remember").toContain(`**${ui["menu.remember"].replace("{{count}}", "2")}**`)
  // The French guide sets off the colon with a no-break space, the text for the composer with a plain one.
  expect(guide.replace(/\u00a0/g, " "), "remember.intro").toContain(ui["remember.intro"].replace(/\u00a0/g, " "))
  // The terminal's commands, and its section (the terminal's own words are English).
  const terminal = section(guide, 3)
  for (const key of ["tui.command.jump", "tui.command.mark", "tui.command.back", "tui.command.toggle", "command.diagnose", "mark.remove"]) expect(terminal, key).toContain(`**${ui[key]}**`)
  expect(terminal).toContain(`**${ui["tui.count"].replace("{{count}}", "230")}**`)
  // "↑ #7 · 4:37 PM" under a reply and "Message #7" in the menu of the message it answers, as the app shows them.
  expect(guide, "footer.answerAt").toContain(`**${ui["footer.answerAt"].replace("{{number}}", "7").replace("{{time}}", times[locale])}**`)
  expect(guide, "menu.number").toContain(`**${ui["menu.number"].replace("{{number}}", "7")}**`)
  // What a screen reader is given for a marked square.
  expect(guide, "square.label.red").toContain(`**${ui["square.label.red"]?.replace("{{number}}", "7")}**`)
  // Where the switches are, and where a command gets a shortcut.
  expect(guide).toContain(`**${app[locale].settings} › ${ui["settings.title"]}**`)
  expect(guide).toContain(`**${app[locale].settings} › ${app[locale].shortcuts}**`)
})

test.each(Object.keys(guides))("guide %s has the section on the terminal, with its install, commands, picture and limits", (code) => {
  const guide = text(code)
  expect(guide.match(/^## .*$/gm), file(code)).toHaveLength(4)
  const terminal = section(guide, 3)
  expect(terminal).toContain(`src="docs/screenshots/${pictures[code]}/terminal.png"`)
  // Install: the opencode.json entry of the install section covers it; cli.json for the terminal only.
  for (const word of ["`opencode.json`", "`~/.config/opencode/cli.json`", "OpenCode 2.6.6"]) expect(terminal, word).toContain(word)
  // Use: a click or /wp, a right click or /wp-mark, ★ and ↩.
  for (const word of ["`/wp 7`", "`/wp-mark 7`", "**★**", "**↩**", "**Ctrl+P**"]) expect(terminal, word).toContain(word)
  // Limits: the hidden sidebar and its keys, and the terminal's own Jump to message.
  for (const word of ["**Ctrl+X**", "**B**", "**Jump to message**"]) expect(terminal, word).toContain(word)
})

test("the English guide no longer says Waypoints does not work in the terminal", () => {
  expect(english).not.toMatch(/not work in the terminal/)
})

const install = (guide) => guide.slice(guide.search(/^## /m)).split(/^## /m)[1]
const pins = ["opencode plugin add opencode-waypoints@0.2.1", "opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1"]

test.each(Object.keys(guides))("guide %s names the version of the package in every versioned item", (code) => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  const guide = text(code)
  const name = file(code)
  expect(guide.match(/^## .*$/m)[0], name).toMatch(new RegExp(` · v${version.replaceAll(".", "\\.")}$`))
  expect(install(guide), name).toContain(`opencode plugin add github:itsfinidi/opencode-waypoints#v${version}\n`)
  expect(guide, name).toContain(`/archive/refs/tags/v${version}.zip`)
  expect(guide, name).toContain(`git clone --branch v${version} https://github.com/itsfinidi/opencode-waypoints.git`)
  if (npmHasVersion) expect(install(guide), name).toMatch(/^opencode plugin add opencode-waypoints$/m)
  else expect(guide, name).not.toMatch(/^opencode plugin add opencode-waypoints$/m)
  expect(guide, name).toMatch(/^opencode plugin update opencode-waypoints$/m)
  // OpenCode Desktop 2.5.1 keeps 0.2.1: the only other version, and only on the two lines that pin it.
  const lines = guide.split("\n")
  for (const pin of pins) expect(lines, name).toContain(pin)
  const rest = lines.filter((line) => !pins.includes(line)).join("\n")
  expect([...new Set(rest.match(/\bv\d+\.\d+\.\d+\b|@\d+\.\d+\.\d+\b/g))], name).toEqual([`v${version}`])
  expect(guide, name).not.toMatch(/refs\/heads|opencode-waypoints\n```\n\n.*main/)
})

test("the changelog opens with the version of the package", () => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  expect(readFileSync(join(root, "CHANGELOG.md"), "utf8")).toContain(`\n## [${version}](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v${version}) — `)
})

test("the interface languages the guides name are the dictionaries that exist", () => {
  expect(Object.keys(messages).sort()).toEqual(["br", "de", "en", "es", "fr", "it", "ja", "ko", "zh"])
})
