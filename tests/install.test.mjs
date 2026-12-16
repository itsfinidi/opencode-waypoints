import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, expect, test } from "vitest"
import { applyInstall, planInstall } from "../scripts/install.mjs"

const repo = join(dirname(fileURLToPath(import.meta.url)), "..")
const roots = []
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

/** A temporary config folder and a folder that looks like a copy of the plugin. */
function fixture(name = "opencode-waypoints") {
  const root = mkdtempSync(join(tmpdir(), "waypoints-install-"))
  roots.push(root)
  const config = join(root, "config")
  const folder = join(root, name)
  mkdirSync(config)
  mkdirSync(folder)
  writeFileSync(join(folder, "package.json"), JSON.stringify({ name: "opencode-waypoints" }))
  return { root, config, plugin: process.platform === "win32" ? folder.replaceAll("\\", "/") : folder }
}
const parseJsonc = (text) => JSON.parse(text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/,(\s*[\]}])/g, "$1"))

test("adds one entry, keeps comments and line endings, and is idempotent", () => {
  // Windows forbids quotes in file names; elsewhere they test JSON escaping.
  const { config, plugin } = fixture(process.platform === "win32" ? "waypoints copy ñ 1" : 'waypoints "copy" ñ 1')
  const file = join(config, "opencode.jsonc")
  writeFileSync(file, '{\r\n  // models\r\n  "model": "demo/model",\r\n  "plugins": [\r\n    "/other/plugin", // keep\r\n  ],\r\n}\r\n')
  const plan = planInstall(config, plugin)
  expect(plan.errors).toEqual([])
  expect(plan.changes.map((change) => change.action)).toEqual(["update"])
  applyInstall(plan)
  const text = readFileSync(file, "utf8")
  expect(text).toMatch(/\/\/ models/)
  expect(text).toMatch(/\/\/ keep/)
  expect(text.replaceAll("\r\n", "")).not.toMatch(/\n/)
  expect(parseJsonc(text).plugins).toEqual(["/other/plugin", plugin])
  expect(parseJsonc(text).model).toBe("demo/model")
  expect(readdirSync(config).filter((name) => name.startsWith("opencode.jsonc.waypoints-backup-"))).toHaveLength(1)
  const before = readFileSync(file)
  const again = planInstall(config, plugin)
  expect(again.changes.map((change) => change.action)).toEqual(["none"])
  applyInstall(again)
  expect(readFileSync(file)).toEqual(before)
  expect(readdirSync(config).filter((name) => name.includes("waypoints-backup"))).toHaveLength(1)
})

test("switching to a local copy replaces only official Git and npm entries, and keeps their options", () => {
  const { config, plugin } = fixture()
  const file = join(config, "opencode.jsonc")
  const others = ["github:someone/opencode-waypoints", "github:itsfinidi/opencode-waypoints-extra", "opencode-waypoints@git+https://github.com/someone/fork.git", "unrelated"]
  for (const spec of ["github:itsfinidi/opencode-waypoints#v0.1.0", "github:itsfinidi/opencode-waypoints", "git+https://github.com/itsfinidi/opencode-waypoints.git#main", "opencode-waypoints@0.1.0", "opencode-waypoints"]) {
    writeFileSync(file, JSON.stringify({ plugins: [...others, spec] }))
    const plan = planInstall(config, plugin)
    expect(plan.errors).toEqual([])
    expect(JSON.parse(plan.changes[0].after).plugins).toEqual([...others, plugin])
    expect(plan.changes[0].previous).toBe(spec)
  }
  const text = '{"plugins":[{/* keep */"package":"opencode-waypoints@latest","options":{"compact":true}}]}'
  writeFileSync(file, text)
  const plan = planInstall(config, plugin)
  expect(plan.changes[0].after).toBe(text.replace("opencode-waypoints@latest", plugin))
  applyInstall(plan)
  expect(planInstall(config, plugin).changes[0].action).toBe("none")
  for (const existing of [plugin, "opencode-waypoints"]) {
    writeFileSync(file, JSON.stringify({ plugins: [existing, "github:itsfinidi/opencode-waypoints"] }))
    expect(planInstall(config, plugin).errors[0]).toMatch(/several/)
  }
})

test("creates a missing config, replaces one older copy and refuses ambiguous edits", () => {
  const { root, config, plugin } = fixture()
  const created = planInstall(config, plugin)
  expect(created.changes.map((change) => change.action)).toEqual(["create"])
  applyInstall(created)
  expect(JSON.parse(readFileSync(join(config, "opencode.json"), "utf8"))).toEqual({ $schema: "https://opencode.ai/config.json", plugins: [plugin] })

  const old = join(root, "opencode-waypoints-0.0.9")
  mkdirSync(old)
  writeFileSync(join(old, "package.json"), JSON.stringify({ name: "opencode-waypoints" }))
  writeFileSync(join(config, "opencode.json"), JSON.stringify({ plugins: ["/keep/me", old] }, null, 2))
  const replaced = planInstall(config, plugin)
  expect(replaced.changes.map((change) => change.action)).toEqual(["replace"])
  applyInstall(replaced)
  expect(JSON.parse(readFileSync(join(config, "opencode.json"), "utf8")).plugins).toEqual(["/keep/me", plugin])

  const cases = {
    twoCopies: { "opencode.json": JSON.stringify({ plugins: [old, join(root, "opencode-waypoints-0.0.8")] }) },
    notArray: { "opencode.json": '{"plugins": "x"}' },
    broken: { "opencode.json": '{"plugins": [' },
    duplicateKey: { "opencode.json": '{"plugins": [], "plugins": []}' },
    notObject: { "opencode.json": "[]" },
    bothFiles: { "opencode.json": "{}", "opencode.jsonc": "{}" },
  }
  for (const [name, files] of Object.entries(cases)) {
    const dir = join(root, name)
    mkdirSync(dir)
    for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text)
    const refused = planInstall(dir, plugin)
    expect(refused.errors, name).toHaveLength(1)
    expect(() => applyInstall(refused), name).toThrow()
    for (const [file, text] of Object.entries(files)) expect(readFileSync(join(dir, file), "utf8"), name).toBe(text)
    expect(readdirSync(dir).sort(), name).toEqual(Object.keys(files).sort())
  }
  expect(planInstall(config, join(root, "missing")).errors).toHaveLength(1)
  const fresh = join(root, "fresh", "opencode")
  applyInstall(planInstall(fresh, plugin))
  expect(JSON.parse(readFileSync(join(fresh, "opencode.json"), "utf8")).plugins).toEqual([plugin])
})

test("keeps other plugins named like Waypoints and comments inside an empty list", () => {
  const { root, config, plugin } = fixture()
  const other = join(root, "opencode-waypoints-extras")
  mkdirSync(other)
  writeFileSync(join(other, "package.json"), JSON.stringify({ name: "opencode-waypoints-extras" }))
  writeFileSync(join(config, "opencode.json"), JSON.stringify({ plugins: [other] }))
  applyInstall(planInstall(config, plugin))
  expect(JSON.parse(readFileSync(join(config, "opencode.json"), "utf8")).plugins).toEqual([other, plugin])

  writeFileSync(join(config, "opencode.json"), '{"plugins": [ /* keep me */ ]}')
  applyInstall(planInstall(config, plugin))
  const text = readFileSync(join(config, "opencode.json"), "utf8")
  expect(text).toMatch(/\/\* keep me \*\//)
  expect(parseJsonc(text).plugins).toEqual([plugin])
})

test("never touches the terminal's configuration", () => {
  const { config, plugin } = fixture()
  writeFileSync(join(config, "cli.json"), '{ "theme": "system" }\n')
  applyInstall(planInstall(config, plugin))
  expect(readFileSync(join(config, "cli.json"), "utf8")).toBe('{ "theme": "system" }\n')
})

test("rejects a preview that is out of date, and leaves no temporary file when a write fails", () => {
  const { config, plugin } = fixture()
  const file = join(config, "opencode.json")
  writeFileSync(file, '{"plugins": []}')
  const stale = planInstall(config, plugin)
  writeFileSync(file, '{"plugins": [], "model": "changed"}')
  expect(() => applyInstall(stale)).toThrow(/changed/)
  expect(readFileSync(file, "utf8")).toBe('{"plugins": [], "model": "changed"}')

  const original = readFileSync(file)
  const plan = planInstall(config, plugin)
  expect(() =>
    applyInstall(plan, {
      rename() {
        throw new Error("disk full")
      },
    }),
  ).toThrow(/disk full/)
  expect(readFileSync(file)).toEqual(original)
  expect(readdirSync(config).filter((name) => name.endsWith(".tmp"))).toEqual([])
})

test("the command previews, asks, and with --yes installs into the folder it is told", () => {
  const { config } = fixture()
  const script = join(repo, "scripts/install.mjs")
  const help = execFileSync(process.execPath, [script, "--help"], { encoding: "utf8" })
  expect(help).toMatch(/Usage: node scripts\/install\.mjs/)
  expect(readdirSync(config)).toEqual([])

  // Closed input counts as "no".
  const declined = execFileSync(process.execPath, [script, "--config-dir", config], { encoding: "utf8", input: "" })
  expect(declined).toMatch(/create with this plugin/)
  expect(declined).toMatch(/Nothing was changed/)
  expect(readdirSync(config)).toEqual([])

  const done = execFileSync(process.execPath, [script, "--yes", "--config-dir", config], { encoding: "utf8" })
  expect(done).toMatch(/Updated .*opencode\.json/)
  const entry = JSON.parse(readFileSync(join(config, "opencode.json"), "utf8")).plugins[0]
  expect(JSON.parse(readFileSync(join(entry, "package.json"), "utf8")).name).toBe("opencode-waypoints")
  const again = execFileSync(process.execPath, [script, "--yes", "--config-dir", config], { encoding: "utf8" })
  expect(again).toMatch(/Already installed/)
})
