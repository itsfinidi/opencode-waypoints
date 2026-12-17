import { expect, test } from "vitest"
import { guard, guardAsync, problems } from "../src/app/guard"

/** Lets every pending promise callback run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

test("guard returns what the function returns", () => {
  expect(guard("guard.ok", () => 42, 0)).toBe(42)
  expect(problems().has("guard.ok")).toBe(false)
})

test("guard swallows and records", () => {
  const result = guard(
    "guard.throws",
    (): number => {
      throw new Error("Timeline is gone")
    },
    -1,
  )
  expect(result).toBe(-1)
  expect(problems().get("guard.throws")).toBe("Timeline is gone")
})

test("guard records what is thrown even when it is not an Error, or cannot be read", () => {
  guard("guard.string", () => {
    throw "plain text"
  }, undefined)
  expect(problems().get("guard.string")).toBe("plain text")
  const unreadable = {
    toString() {
      throw new Error("no")
    },
  }
  expect(() =>
    guard("guard.unreadable", () => {
      throw unreadable
    }, undefined),
  ).not.toThrow()
  expect(problems().has("guard.unreadable")).toBe(true)
})

test("guard keeps a recorded problem short", () => {
  guard("guard.long", () => {
    throw new Error("x".repeat(5000))
  }, undefined)
  expect(problems().get("guard.long")!.length).toBeLessThanOrEqual(200)
})

test("guardAsync never rejects", async () => {
  const unhandled: unknown[] = []
  const listen = (reason: unknown) => unhandled.push(reason)
  process.on("unhandledRejection", listen)
  try {
    expect(guardAsync("async.rejects", () => Promise.reject(new Error("server down")))).toBeUndefined()
    expect(() =>
      guardAsync("async.throws", () => {
        throw new Error("thrown at once")
      }),
    ).not.toThrow()
    guardAsync("async.ok", async () => "fine")
    await settle()
    await settle()
  } finally {
    process.off("unhandledRejection", listen)
  }
  expect(unhandled).toEqual([])
  expect(problems().get("async.rejects")).toBe("server down")
  expect(problems().get("async.throws")).toBe("thrown at once")
  expect(problems().has("async.ok")).toBe(false)
})
