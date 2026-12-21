import { describe, expect, test } from "vitest"
import { problems } from "../src/guard"
import { whenLive } from "../src/tui/commands"

describe("whenLive", () => {
  test("runs the command with the part when it runs", async () => {
    const seen: unknown[] = []
    const live = { name: "live" }
    await whenLive(() => live, "tui.command.test", (part) => void seen.push(part), () => seen.push("toast"))
    expect(seen).toEqual([live])
  })

  test("when the part can't run, only the toast: the command is still the plugin's, so nothing is sent", async () => {
    const seen: unknown[] = []
    await whenLive(() => undefined, "tui.command.test", () => void seen.push("ran"), () => seen.push("toast"))
    expect(seen).toEqual(["toast"])
  })

  test("never rejects, and records what failed", async () => {
    await expect(whenLive(() => ({}), "tui.command.run", () => Promise.reject(new Error("boom")), () => undefined)).resolves.toBeUndefined()
    await expect(whenLive(() => ({}), "tui.command.run2", () => { throw new Error("boom") }, () => undefined)).resolves.toBeUndefined()
    await expect(whenLive(() => undefined, "tui.command.toast", () => undefined, () => { throw new Error("boom") })).resolves.toBeUndefined()
    await expect(whenLive(() => { throw new Error("boom") }, "tui.command.live", () => undefined, () => undefined)).resolves.toBeUndefined()
    for (const name of ["tui.command.run", "tui.command.run2", "tui.command.toast", "tui.command.live"]) expect(problems().get(name), name).toBeDefined()
  })
})
