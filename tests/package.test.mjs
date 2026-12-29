import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const read = (path) => JSON.parse(readFileSync(path, "utf8"))
const pkg = read(join(root, "package.json"))
const dirs = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

test("the versions agree and the checkout cannot be published by accident", () => {
  const lock = read(join(root, "package-lock.json"))
  expect(lock.version).toBe(pkg.version)
  expect(lock.packages[""].version).toBe(pkg.version)
  expect(pkg.private).toBe(true)
  expect(pkg.repository).toBe("github:itsfinidi/opencode-waypoints")
})

test("a Git install needs no preparation", () => {
  // npm prepares a Git dependency when one of these exists, which would run a build inside OpenCode.
  for (const hook of ["build", "prepare", "prepack", "preinstall", "install", "postinstall"]) expect(pkg.scripts, hook).not.toHaveProperty(hook)
  expect(pkg.dependencies ?? {}).toEqual({})
  expect(Object.keys(pkg.exports)).toEqual(["./gui-experimental", "./tui"])
  expect(pkg.exports["./gui-experimental"]).toBe("./gui/plugin.toml")
  // The terminal's part: no server part, so one entry in opencode.json or cli.json loads it.
  expect(pkg.exports["./tui"]).toBe("./tui/index.tsx")
  // The built plugin and the installer are in the repository, so a clone or a ZIP works as it is.
  const wanted = ["gui/init.js", "gui/plugin.toml", "scripts/install.mjs", "tui/index.tsx"]
  const tracked = execFileSync("git", ["ls-files", ...wanted], { cwd: root, encoding: "utf8" }).trim().split(/\r?\n/)
  expect(tracked.sort()).toEqual(wanted)
  expect([...pkg.files].sort()).toEqual(["LICENSE", "README.es.md", "README.md", "gui", "tui"])
})

test("every dictionary's locale file is in the repository", () => {
  // The build writes gui/locales/<id>.json; an untracked one would be missing from a clone, a ZIP and a Git install.
  const wanted = Object.keys(messages).map((id) => `gui/locales/${id}.json`).sort()
  const tracked = execFileSync("git", ["ls-files", "--", "gui/locales"], { cwd: root, encoding: "utf8" }).trim().split(/\r?\n/).sort()
  expect(tracked).toEqual(wanted)
})

test("the npm archive ships only the built plugin and public docs", () => {
  const dir = mkdtempSync(join(tmpdir(), "waypoints-archive-"))
  dirs.push(dir)
  expect(pkg.scripts["pack:plugin"]).toBe("node scripts/build.mjs && node scripts/pack.mjs")
  execFileSync(process.execPath, [join(root, "scripts/pack.mjs")], { cwd: dir, stdio: "pipe" })
  const archive = `opencode-waypoints-${pkg.version}.tgz`
  const listed = execFileSync("tar", ["-tzf", archive], { cwd: dir, encoding: "utf8" }).trim().split(/\r?\n/).map((path) => path.replace(/^package\//, ""))
  const locales = readdirSync(join(root, "gui/locales")).sort().map((file) => `gui/locales/${file}`)
  expect(locales.length).toBeGreaterThan(0)
  expect(listed.sort()).toEqual(["LICENSE", "README.md", "gui/init.js", "gui/plugin.toml", ...locales, "package.json", "tui/index.tsx"].sort())
  execFileSync("tar", ["-xzf", archive], { cwd: dir })
  expect(readdirSync(dir).sort()).toEqual([archive, "package"])
  const unpacked = join(dir, "package")
  // The page on npm and the guide place the strip alike.
  const place = "strip of numbered squares to the left of the conversation's text"
  for (const guide of [root, unpacked]) expect(readFileSync(join(guide, "README.md"), "utf8")).toContain(place)
  for (const file of ["gui/init.js", "gui/plugin.toml", ...locales, "tui/index.tsx"]) expect(readFileSync(join(unpacked, file)), file).toEqual(readFileSync(join(root, file)))
  expect(readFileSync(join(unpacked, "LICENSE"))).toEqual(readFileSync(join(root, "LICENSE")))
  const readme = readFileSync(join(unpacked, "README.md"), "utf8")
  expect(readme).toMatch(/^opencode plugin add opencode-waypoints$/m)
  expect(readme.replace(/\s+/g, " ")).toContain("OpenCode Desktop 2.6.1 or later")
  expect(readme).not.toMatch(/internal parts/)
  // It describes this version: the time under each reply and Use again.
  expect(readme.replace(/\s+/g, " ")).toContain('"↑ #7 · 4:37 PM"')
  expect(readme.replace(/\s+/g, " ")).toContain("mark it or use it again")
  // And the terminal part, with the version it needs.
  expect(readme.replace(/\s+/g, " ")).toContain("OpenCode 2.6.6 or later in the terminal")
  expect(readme).not.toMatch(/does not work in the terminal/)
  // What 0.7 added, and what the terminal leaves out.
  expect(readme).toContain("Add a name…")
  expect(readme).toContain("Right-click a reply")
  // npm has no copy of the pictures: they come from this version's tag, by absolute address.
  const pictures = [...readme.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)].map((match) => match[1])
  expect(pictures.length).toBeGreaterThan(0)
  const base = `https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v${pkg.version}/`
  for (const url of pictures) {
    expect(url.startsWith(base), url).toBe(true)
    expect(readFileSync(join(root, url.slice(base.length))).length, url).toBeGreaterThan(0)
  }
  const manifest = read(join(unpacked, "package.json"))
  expect(manifest.name).toBe("opencode-waypoints")
  expect(manifest.version).toBe(pkg.version)
  expect(manifest.exports).toEqual(pkg.exports)
  expect(manifest.keywords).toEqual(pkg.keywords)
  expect(manifest.keywords).toContain("opencode-plugin")
  for (const field of ["private", "scripts", "devDependencies", "dependencies", "type"]) expect(manifest, field).not.toHaveProperty(field)
})
