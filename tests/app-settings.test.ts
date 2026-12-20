import { expect, test } from "vitest"
import { readSettings, writeSettings } from "../src/app/settings"
import { startWindow } from "../src/app/window"
import { msgID, rootSession, transcript } from "./fixtures/api"
import { fakeCtx, fakeStore, session } from "./fixtures/ctx"
import { byKey, node, walk, type FakeNode } from "./fixtures/ui"

const SESSION = "ses_sampleA000000000000000"
const PROPS = { sessionId: SESSION, height: 823, width: 1400 }

type Page = { id: string; title: string; entries?: { id: string; title: string }[]; render: (view: unknown, props: unknown) => unknown }

async function shown() {
  const fake = fakeCtx()
  fake.server.put("local", SESSION, { data: rootSession(SESSION), messages: transcript(5), inbox: [] })
  fake.route(session(SESSION))
  startWindow(fake.ctx, fake.host)
  await fake.clock.flush()
  fake.loadTranscript(SESSION, transcript(5))
  return fake
}

const page = (fake: ReturnType<typeof fakeCtx>) => fake.added.settings[0] as Page
const drawPage = (fake: ReturnType<typeof fakeCtx>) => node(page(fake).render(fake.view, {}))
const toggle = (root: FakeNode, key: string) => byKey(root, key)!
const footer = (fake: ReturnType<typeof fakeCtx>) => fake.render("answer", { messageId: msgID(2, "a"), sessionId: SESSION })

test("settings page has the two switches", async () => {
  const fake = await shown()
  expect(fake.added.settings).toHaveLength(1)
  expect(page(fake)).toMatchObject({ id: "waypoints", title: "Waypoints" })
  expect(page(fake).entries!.map((entry) => entry.title)).toEqual(["Show the message strip", "Show the number on each message"])
  const root = drawPage(fake)
  const rows = walk(root).filter((each) => each.type === "settingsRow")
  expect(rows.map((each) => each.props.title)).toEqual(["Show the message strip", "Show the number on each message"])
  expect(rows.map((each) => each.props.id)).toEqual(page(fake).entries!.map((entry) => entry.id))
  expect(walk(root).filter((each) => each.type === "switch").map((each) => each.props.checked)).toEqual([true, true])
})

test("settings switches hide strip and footer", async () => {
  const fake = await shown()
  expect(fake.render("strip", PROPS)).not.toBeNull()
  expect(footer(fake)).not.toBeNull()
  toggle(drawPage(fake), "strip").props.onChange({ kind: "change", checked: false })
  expect(fake.store.data.get("settings")).toEqual({ strip: false, numbers: true })
  expect(fake.render("strip", PROPS)).toBeNull()
  expect(footer(fake)).not.toBeNull()
  expect(toggle(drawPage(fake), "strip").props.checked).toBe(false)
  toggle(drawPage(fake), "numbers").props.onChange({ kind: "change", checked: false })
  expect(footer(fake)).toBeNull()
  // A change event without `checked` flips the switch.
  toggle(drawPage(fake), "strip").props.onChange({ kind: "change" })
  toggle(drawPage(fake), "numbers").props.onChange({ kind: "change" })
  expect(fake.render("strip", PROPS)).not.toBeNull()
  expect(footer(fake)).not.toBeNull()
})

test("a switch whose store throws does not throw", async () => {
  const fake = await shown()
  fake.store.Value("settings", {}).Set = () => {
    throw new Error("Sample question")
  }
  expect(() => toggle(drawPage(fake), "strip").props.onChange({ kind: "change", checked: false })).not.toThrow()
})

test("settings page follows the language", async () => {
  const fake = await shown()
  fake.speak("fr")
  expect(fake.added.settings).toHaveLength(1)
  expect(page(fake).entries!.map((entry) => entry.title)).toEqual(["Afficher la bande des messages", "Afficher le numéro sur chaque message"])
  expect(walk(drawPage(fake)).filter((each) => each.type === "settingsRow").map((each) => each.props.title)).toEqual(["Afficher la bande des messages", "Afficher le numéro sur chaque message"])
})

test("writeSettings keeps the other switch and what another version wrote", () => {
  const store = fakeStore(new Map([["settings", { strip: "yes", numbers: false, extra: 1 }]])) as unknown as StoreService
  writeSettings(store, { strip: false })
  expect(readSettings(store)).toEqual({ strip: false, numbers: false })
  expect(store.Value("settings", {}).Get()).toEqual({ strip: false, numbers: false, extra: 1 })
})
