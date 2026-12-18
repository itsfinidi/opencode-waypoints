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
