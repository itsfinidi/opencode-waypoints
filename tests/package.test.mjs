import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, expect, test } from "vitest"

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
  expect(Object.keys(pkg.exports)).toEqual(["./gui-experimental"])
  const entry = pkg.exports["./gui-experimental"]
  expect(entry).toBe("./dist/gui-experimental.cjs")
  // The built plugin and the installer are in the repository, so a clone or a ZIP works as it is.
  const tracked = execFileSync("git", ["ls-files", "dist/gui-experimental.cjs", "scripts/install.mjs"], { cwd: root, encoding: "utf8" }).trim().split("\n")
  expect(tracked).toEqual(["dist/gui-experimental.cjs", "scripts/install.mjs"])
  expect([...pkg.files].sort()).toEqual(["LICENSE", "README.es.md", "README.md", "dist/gui-experimental.cjs"])
})

test("the npm archive ships only the built plugin and public docs", () => {
  const dir = mkdtempSync(join(tmpdir(), "waypoints-archive-"))
  dirs.push(dir)
  expect(pkg.scripts["pack:plugin"]).toBe("vite build && node scripts/pack.mjs")
  execFileSync(process.execPath, [join(root, "scripts/pack.mjs")], { cwd: dir, stdio: "pipe" })
  const archive = `opencode-waypoints-${pkg.version}.tgz`
  execFileSync("tar", ["-xzf", archive], { cwd: dir })
  expect(readdirSync(dir).sort()).toEqual([archive, "package"])
  const unpacked = join(dir, "package")
  expect(readdirSync(unpacked).sort()).toEqual(["LICENSE", "README.md", "dist", "package.json"])
  expect(readdirSync(join(unpacked, "dist"))).toEqual(["gui-experimental.cjs"])
  expect(readFileSync(join(unpacked, "dist/gui-experimental.cjs"))).toEqual(readFileSync(join(root, "dist/gui-experimental.cjs")))
  expect(readFileSync(join(unpacked, "LICENSE"))).toEqual(readFileSync(join(root, "LICENSE")))
  expect(readFileSync(join(unpacked, "README.md"), "utf8")).toMatch(/^opencode plugin add opencode-waypoints$/m)
  const manifest = read(join(unpacked, "package.json"))
  expect(manifest.name).toBe("opencode-waypoints")
  expect(manifest.version).toBe(pkg.version)
  expect(manifest.exports).toEqual(pkg.exports)
  for (const field of ["private", "scripts", "devDependencies", "dependencies", "type"]) expect(manifest, field).not.toHaveProperty(field)
})
