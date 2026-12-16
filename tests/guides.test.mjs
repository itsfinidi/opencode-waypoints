import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
// Guide → the interface dictionary its reader sees. OpenCode has no European Portuguese
// interface, so that guide quotes the Brazilian labels.
const guides = { "": "en", es: "es", fr: "fr", de: "de", it: "it", pt: "br", br: "br", zh: "zh", ja: "ja", ko: "ko" }
// The app's own names for the places the guides point to, from OpenCode Desktop 2.5.1.
const app = {
  en: { settings: "Settings", preferences: "Preferences", shortcuts: "Shortcuts", newTimeline: "New timeline" },
  es: { settings: "Ajustes", preferences: "Preferencias", shortcuts: "Atajos", newTimeline: "Nueva cronología" },
  fr: { settings: "Paramètres", preferences: "Préférences", shortcuts: "Raccourcis", newTimeline: "Nouvelle chronologie" },
  de: { settings: "Einstellungen", preferences: "Präferenzen", shortcuts: "Tastenkombinationen", newTimeline: "Neue Timeline" },
  it: { settings: "Impostazioni", preferences: "Preferenze", shortcuts: "Scorciatoie", newTimeline: "Nuova sequenza temporale" },
  br: { settings: "Configurações", preferences: "Preferências", shortcuts: "Atalhos", newTimeline: "Nova linha do tempo" },
  zh: { settings: "设置", preferences: "偏好设置", shortcuts: "快捷键", newTimeline: "新版时间线" },
  ja: { settings: "設定", preferences: "環境設定", shortcuts: "ショートカット", newTimeline: "新しいタイムライン" },
  ko: { settings: "설정", preferences: "환경 설정", shortcuts: "단축키", newTimeline: "새 타임라인" },
}
const file = (code) => (code ? `README.${code}.md` : "README.md")
const text = (code) => readFileSync(join(root, file(code)), "utf8")
const english = text("")

const fences = (guide) => [...guide.matchAll(/^ *```[a-z]*\n([\s\S]*?)^ *```/gm)].map((match) => match[1])
const targets = (guide) => [...guide.matchAll(/\]\(([^)\s]+)\)|(?:href|src|srcset)="([^"]+)"/g)].map((match) => match[1] ?? match[2])
const shape = (guide) => guide.split("\n").map((line) => (/^#{1,6} /.test(line) ? line.match(/^#+/)[0] : /^\s*- /.test(line) ? "-" : /^\s*\d+\. /.test(line) ? "1." : /^\s*\|/.test(line) ? "|" : /^\s*```/.test(line) ? "```" : line.trim() === "" ? "" : "p"))
const header = (guide) => guide.slice(0, guide.indexOf("\n---\n")).split("\n").filter((line) => !line.startsWith('<p align="center"><strong>'))

test.each(Object.keys(guides))("guide %s exists and has the shape of the English one", (code) => {
  expect(existsSync(join(root, file(code)))).toBe(true)
  expect(shape(text(code))).toEqual(shape(english))
})

test.each(Object.keys(guides))("guide %s keeps the header, the language links, the commands and the link targets", (code) => {
  const guide = text(code)
  expect(header(guide)).toEqual(header(english))
  expect(fences(guide)).toEqual(fences(english))
  // The Spanish guide has its own screenshot; everything else points to the same places.
  const same = (list) => list.map((target) => target.replace("docs/screenshots/es.png", "docs/screenshots/en.png"))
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

test.each(Object.entries(guides))("guide %s quotes the interface as its reader sees it (%s)", (code, locale) => {
  const guide = text(code)
  const ui = messages[locale]
  for (const key of ["settings.rail", "settings.numbers", "command.toggle", "command.back", "command.diagnose", "mark.remove"]) expect(guide, key).toContain(`**${ui[key]}**`)
  expect(guide).toContain(`**${app[locale].settings} → ${app[locale].preferences}**`)
  expect(guide).toContain(`**${app[locale].settings} → ${app[locale].shortcuts}**`)
  expect(guide).toContain(`**${app[locale].newTimeline}**`)
})

test("every versioned item of the guides names the version of the package", () => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  for (const code of Object.keys(guides)) {
    const guide = text(code)
    const name = file(code)
    expect(guide.match(/^## .*$/m)[0], name).toMatch(new RegExp(` · v${version.replaceAll(".", "\\.")}$`))
    expect(guide, name).toContain(`opencode plugin add github:itsfinidi/opencode-waypoints#v${version}\n`)
    expect(guide, name).toContain(`/archive/refs/tags/v${version}.zip`)
    expect(guide, name).toContain(`git clone --branch v${version} https://github.com/itsfinidi/opencode-waypoints.git`)
    expect(guide, name).toMatch(/^opencode plugin add opencode-waypoints$/m)
    expect(guide, name).toMatch(/^opencode plugin update opencode-waypoints$/m)
    // No other version, and nothing that installs an unpinned branch.
    expect([...new Set(guide.match(/\bv\d+\.\d+\.\d+\b/g))], name).toEqual([`v${version}`])
    expect(guide, name).not.toMatch(/refs\/heads|opencode-waypoints\n```\n\n.*main/)
  }
})

test("the changelog opens with the version of the package", () => {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
  expect(readFileSync(join(root, "CHANGELOG.md"), "utf8")).toContain(`\n## [${version}](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v${version}) — `)
})

test("the interface languages the guides name are the dictionaries that exist", () => {
  expect(Object.keys(messages).sort()).toEqual(["br", "de", "en", "es", "fr", "it", "ja", "ko", "zh"])
})
