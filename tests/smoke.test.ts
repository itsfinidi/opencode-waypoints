import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

test("the built bundle is one CommonJS file exporting a plugin definition", () => {
  const code = readFileSync("dist/gui-experimental.cjs", "utf8")
  expect(code).toMatch(/exports|module\.exports/)
  expect(code).not.toMatch(/require\(["']solid-js\/(?!web|store)/)
})
