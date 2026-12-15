import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const code = readFileSync("dist/gui-experimental.cjs", "utf8")
// The modules the app shares with a plugin's GUI. Anything else would have to be bundled.
const SHARED = ["effect", "@opencode/plugin/gui", "@opencode/client", "@opencode/client/solid", "solid-js", "solid-js/web", "solid-js/store"]

test("the built bundle is one CommonJS file exporting a plugin definition", () => {
  expect(code).toMatch(/exports|module\.exports/)
  expect(code).toContain(".wp-rail")
})

test("the bundle only requires modules the app provides", () => {
  const required = [...code.matchAll(/require\(["']([^"']+)["']\)/g)].map((match) => match[1])
  expect(required.length).toBeGreaterThan(0)
  expect(required.filter((name) => !SHARED.includes(name!))).toEqual([])
})

test("the bundle never writes the window's location or history", () => {
  expect(code).not.toMatch(/location\.(hash|href|assign|replace)\s*[=(]/)
  expect(code).not.toMatch(/history\.(pushState|replaceState)/)
})
