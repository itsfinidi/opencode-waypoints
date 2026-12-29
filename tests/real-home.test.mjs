// The comparison of the real OpenCode profile before and after a check (dev/real/profile.mjs).
// Synthetic snapshots only: nothing here reads the real home.
import { expect, test } from "vitest"
import { realHomeChanges } from "../dev/real/profile.mjs"

const SNAP = ".local/share/opencode/snapshot"
const snapshot = (entries) => JSON.stringify({ version: 2, entries })
const before = snapshot({
  [SNAP]: "1 0 40775",
  [`${SNAP}/aaa`]: "1 0 40775",
  [`${SNAP}/aaa/objects`]: "1 0 40775",
  [`${SNAP}/aaa/objects/19`]: "1 0 40775",
  [`${SNAP}/aaa/objects/19/old`]: "1 9 100444",
})

test("a new object in a snapshot folder that already existed is ignored", () => {
  const after = snapshot({
    ...JSON.parse(before).entries,
    [`${SNAP}/aaa/objects/19`]: "2 0 40775",
    [`${SNAP}/aaa/objects/19/new`]: "2 9 100444",
    [`${SNAP}/aaa/objects/fe`]: "2 0 40775",
    [`${SNAP}/aaa/objects/fe/newer`]: "2 9 100444",
  })
  const { changed, ignored } = realHomeChanges(before, after)
  expect(changed).toEqual([])
  expect(ignored).toContain(`${SNAP}/aaa/objects/fe/newer (added)`)
})

test("a new snapshot folder fails, and so does a removed file", () => {
  const added = snapshot({ ...JSON.parse(before).entries, [SNAP]: "2 0 40775", [`${SNAP}/bbb`]: "2 0 40775", [`${SNAP}/bbb/HEAD`]: "2 9 100644" })
  expect(realHomeChanges(before, added).changed).toEqual([`${SNAP}/bbb (added)`, `${SNAP}/bbb/HEAD (added)`])
  const { [`${SNAP}/aaa/objects/19/old`]: _gone, ...rest } = JSON.parse(before).entries
  expect(realHomeChanges(before, snapshot(rest)).changed).toEqual([`${SNAP}/aaa/objects/19/old (removed)`])
})

// R17: the real server writes a temporary git index next to a snapshot's own index, named after
// the time, its pid and a random part, and removes it again (seen as a removal during a check).
const INDEX = "index.opencode-1797882360354-1277718-6d0bpu2daqq"
const worktree = snapshot({
  ...JSON.parse(before).entries,
  [`${SNAP}/aaa/bbb`]: "1 0 40775",
  [`${SNAP}/aaa/bbb/index`]: "1 9 100644",
})

test("the real server's temporary git index is ignored, created or removed", () => {
  const entries = JSON.parse(worktree).entries
  const created = snapshot({ ...entries, [`${SNAP}/aaa/bbb`]: "2 0 40775", [`${SNAP}/aaa/bbb/${INDEX}`]: "2 9 100644" })
  expect(realHomeChanges(worktree, created)).toEqual({ changed: [], ignored: [`${SNAP}/aaa/bbb (modified)`, `${SNAP}/aaa/bbb/${INDEX} (added)`] })
  const removed = snapshot({ ...entries, [`${SNAP}/aaa/bbb`]: "3 0 40775" })
  expect(realHomeChanges(created, removed)).toEqual({ changed: [], ignored: [`${SNAP}/aaa/bbb (modified)`, `${SNAP}/aaa/bbb/${INDEX} (removed)`] })
})

test("any other removal under snapshot/ still fails, a look-alike index included", () => {
  const entries = JSON.parse(worktree).entries
  const others = [
    `${SNAP}/aaa/bbb/index`,
    `${SNAP}/aaa/bbb/index.opencode-1797882360354-1277718`,
    `${SNAP}/aaa/bbb/index.opencode-x-1277718-6d0bpu2daqq`,
    `${SNAP}/aaa/bbb/index.opencode-1-2-abc.lock`,
    `${SNAP}/aaa/${INDEX}`,
    `${SNAP}/aaa/bbb/ccc/${INDEX}`,
  ]
  for (const path of others) {
    const { [path]: _it, ...without } = entries
    const withIt = snapshot({ ...entries, [path]: "1 9 100644" })
    expect(realHomeChanges(withIt, snapshot(without)).changed, path).toEqual([`${path} (removed)`])
  }
  // A removed folder that held one fails too.
  const { [`${SNAP}/aaa/bbb`]: _folder, [`${SNAP}/aaa/bbb/index`]: _index, ...rest } = entries
  const gone = snapshot({ ...rest })
  expect(realHomeChanges(worktree, gone).changed).toEqual([`${SNAP}/aaa/bbb (removed)`, `${SNAP}/aaa/bbb/index (removed)`])
})

test("the temporary git index of a new snapshot folder fails with it", () => {
  const added = snapshot({ ...JSON.parse(before).entries, [SNAP]: "2 0 40775", [`${SNAP}/ccc`]: "2 0 40775", [`${SNAP}/ccc/ddd`]: "2 0 40775", [`${SNAP}/ccc/ddd/${INDEX}`]: "2 9 100644" })
  expect(realHomeChanges(before, added).changed).toContain(`${SNAP}/ccc (added)`)
})

const OUTPUT = ".local/share/opencode/tool-output"

test("long tool outputs the user's own server saves and clears away are ignored, and nothing else there", () => {
  const entries = { ".local/share/opencode": "9 0 40775", [OUTPUT]: "1 0 40775", [`${OUTPUT}/tool_1a2B`]: "1 9 100644" }
  const base = snapshot(entries)
  const { [`${OUTPUT}/tool_1a2B`]: _old, ...rest } = entries
  const later = snapshot({ ...rest, [OUTPUT]: "2 0 40775", [`${OUTPUT}/tool_3c4D`]: "2 9 100644" })
  expect(realHomeChanges(base, later).changed).toEqual([])
  expect(realHomeChanges(base, later).ignored).toHaveLength(3)
  // One that was there and changes, another name, a folder below.
  expect(realHomeChanges(base, snapshot({ ...entries, [`${OUTPUT}/tool_1a2B`]: "2 7 100644" })).changed).toEqual([`${OUTPUT}/tool_1a2B (modified)`])
  expect(realHomeChanges(base, snapshot({ ...entries, [`${OUTPUT}/other`]: "2 7 100644" })).changed).toEqual([`${OUTPUT}/other (added)`])
  expect(realHomeChanges(base, snapshot({ ...entries, [`${OUTPUT}/tool_1/x`]: "2 7 100644" })).changed).toEqual([`${OUTPUT}/tool_1/x (added)`])
})
