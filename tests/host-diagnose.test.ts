// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { diagnose } from "../src/host/diagnose"
import { jump, resetHealth, type JumpHost } from "../src/host/jump"
import { fakeHost, finish, id } from "./fixtures/host"

let current: ReturnType<typeof fakeHost> | undefined
beforeEach(() => resetHealth())
afterEach(() => {
  current?.dispose()
  current = undefined
  vi.useRealTimers()
})

test("reports missing hooks without throwing on an empty document", () => {
  document.body.replaceChildren()
  const host: JumpHost = {
    path: () => {
      throw new Error("no router")
    },
    run: () => false,
    loaded: () => false,
    more: () => false,
    loadMore: async () => {},
    neighbour: () => undefined,
    timeline: () => undefined,
    sessionKey: () => undefined,
  }
  expect(diagnose(host, "9.9.9")).toEqual({ version: "9.9.9", hooks: { timeline: "missing", rows: "missing", jumpLink: "missing", commands: "untested", numbers: "untested" } })
})

test("reports what it can see before any jump", () => {
  current = fakeHost()
  const result = diagnose(current.host, "2.5.1")
  expect(result.hooks.timeline).toBe("ok")
  expect(result.hooks.rows).toBe("ok")
  expect(result.hooks.jumpLink).toBe("untested")
  expect(result.hooks.commands).toBe("untested")
})

test("reports a link that did not work and commands that did", async () => {
  vi.useFakeTimers()
  current = fakeHost({ followsLinks: false, stepsMove: true, scrollTop: 3 * 155 })
  await finish(jump(current.host, { sessionKey: "sidecar\nses_1", id: id(20), steps: 16 }, new AbortController().signal))
  expect(diagnose(current.host, "2.5.1").hooks).toMatchObject({ jumpLink: "missing", commands: "ok" })
})
