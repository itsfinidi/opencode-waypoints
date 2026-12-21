import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, beforeAll, expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const gui = join(root, "gui")
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const build = (...args) => execFileSync(process.execPath, [join(root, "scripts/build.mjs"), ...args], { cwd: root, stdio: "pipe" })
/** Every file the build writes, by its path inside the output folder. */
const output = (dir) => Object.fromEntries(["init.js", ...readdirSync(join(dir, "locales")).sort().map((file) => `locales/${file}`)].map((file) => [file, readFileSync(join(dir, file))]))
const dirs = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

beforeAll(() => {
  build()
})

test("build writes a CommonJS plugin", () => {
  const code = readFileSync(join(gui, "init.js"), "utf8")
  expect(code).toContain('require("@opencode/plugin")')
  expect(code).not.toMatch(/^import /m)
  expect(code).not.toContain("Intl.")
  expect(code.split("\n")[0]).toMatch(/generated/i)
})

test("build writes one catalog per dictionary", () => {
  expect(readdirSync(join(gui, "locales")).sort()).toEqual(Object.keys(messages).map((code) => `${code}.json`).sort())
  for (const [code, dictionary] of Object.entries(messages)) {
    const text = readFileSync(join(gui, "locales", `${code}.json`), "utf8")
    expect(JSON.parse(text), code).toEqual(dictionary)
    expect(Object.keys(JSON.parse(text)), code).toEqual(Object.keys(dictionary).sort())
    expect(text.endsWith("}\n"), code).toBe(true)
  }
})

test("build is reproducible", () => {
  const first = mkdtempSync(join(tmpdir(), "waypoints-build-"))
  const second = mkdtempSync(join(tmpdir(), "waypoints-build-"))
  dirs.push(first, second)
  build("--out", first)
  build("--out", second)
  expect(output(second)).toEqual(output(first))
  expect(output(gui)).toEqual(output(first))
  expect(existsSync(join(first, "plugin.toml"))).toBe(false)
})

test("build writes the terminal part as one .tsx the terminal compiles", () => {
  const code = readFileSync(join(root, "tui/index.tsx"), "utf8")
  const lines = code.split("\n")
  expect(lines[0]).toBe("/** @jsxImportSource @opentui/solid */")
  expect(lines[1]).toMatch(/generated/i)
  // Only what the terminal provides at run time; every local module and the dictionaries are bundled in.
  const imported = [...code.matchAll(/^\s*(?:import|export)\b[^"'`;]*?\bfrom\s*["']([^"']+)["']/gm), ...code.matchAll(/^\s*import\s*["']([^"']+)["']/gm), ...code.matchAll(/\bimport\(\s*["']([^"']+)["']/g)].map((match) => match[1])
  expect(imported.length).toBeGreaterThan(0)
  for (const name of imported) expect(name, name).toMatch(/^(@opencode\/plugin\/tui|@opentui\/[a-z-]+(\/.*)?|solid-js(\/.*)?)$/)
  expect(imported).toContain("@opencode/plugin/tui")
  expect(code).not.toContain("require(")
  expect(code).not.toMatch(/["']node:/)
  // JSX is left for the terminal to compile, and the version is put in.
  expect(code).toMatch(/<text\b/)
  expect(code).toContain(JSON.stringify(pkg.version))
  expect(code).toContain(messages.en["tui.count"])
  expect(code).toContain(messages.es["mark.remove"])
})

test("a second build changes no byte of the terminal part", () => {
  const first = mkdtempSync(join(tmpdir(), "waypoints-build-"))
  dirs.push(first)
  const before = readFileSync(join(root, "tui/index.tsx"))
  build("--out", first)
  build()
  expect(readFileSync(join(root, "tui/index.tsx"))).toEqual(before)
})

test("the manifest names the package version", () => {
  const manifest = readFileSync(join(gui, "plugin.toml"), "utf8")
  expect(manifest).toMatch(/^id = "opencode-waypoints"$/m)
  expect(manifest).toContain(`\nversion = "${pkg.version}"\n`)
  expect(manifest).toMatch(/^contract = "1\.21"$/m)
  expect(manifest).not.toMatch(/^capabilities/m)
  for (const name of ["marks", "settings"]) expect(manifest).toContain(`[[stores]]\nname = "${name}"\nscope = "global"\n`)
})
