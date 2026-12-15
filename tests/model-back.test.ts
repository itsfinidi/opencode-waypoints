import { expect, test } from "vitest"
import { BACK_MAX, popBack, pushBack, type ReadingPoint } from "../src/model/back"

const row = (n: number): ReadingPoint => ({ kind: "row", turnID: `msg_${n}`, key: `user-message:msg_${n}`, offset: -n })

test("pushBack appends without touching the original", () => {
  const empty: readonly ReadingPoint[] = []
  const one = pushBack(empty, { kind: "end" })
  expect(one).toEqual([{ kind: "end" }])
  expect(empty).toEqual([])
})

test("pushBack keeps the newest 20 points", () => {
  let stack: readonly ReadingPoint[] = []
  for (let n = 1; n <= BACK_MAX + 3; n++) stack = pushBack(stack, row(n))
  expect(stack).toHaveLength(BACK_MAX)
  expect(stack[0]).toEqual(row(4))
  expect(stack.at(-1)).toEqual(row(BACK_MAX + 3))
})

test("popBack returns the newest point and the rest", () => {
  const stack = pushBack(pushBack([], row(1)), row(2))
  expect(popBack(stack)).toEqual({ point: row(2), rest: [row(1)] })
})

test("popBack of an empty stack has no point", () => {
  expect(popBack([])).toEqual({ point: undefined, rest: [] })
})
