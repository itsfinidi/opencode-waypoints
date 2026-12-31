// A stand-in for OpenCode 2.6's `@opencode/ui`: every constructor returns a plain object, so a
// test can read what the strip would draw without the app.
import { messages } from "../../src/i18n"
import type { Texts } from "../../src/view/texts"
import type { Ui } from "../../src/view/ui"

export interface FakeNode {
  type: "box" | "col" | "row" | "frame" | "tooltip" | "text" | "switch" | "settingsRow" | "settingsList" | "virtualList"
  props: Record<string, any>
  children: FakeNode[]
  /** A text node's content. */
  content?: string
}

export function fakeUi(): Ui {
  const container = (type: FakeNode["type"]) => (props: Record<string, any> = {}, children: unknown[] = []) => ({ type, props, children: children.filter(Boolean) })
  const fake = {
    box: container("box"),
    col: container("col"),
    row: container("row"),
    frame: container("frame"),
    tooltip: container("tooltip"),
    text: (content: string | number, props: Record<string, any> = {}) => ({ type: "text", props, children: [], content: String(content) }),
    hex: (color: string) => color,
    switch: (props: Record<string, any>) => ({ type: "switch", props, children: [] }),
    settingsRow: (props: Record<string, any>, control?: unknown) => ({ type: "settingsRow", props, children: control ? [control] : [] }),
    settingsList: container("settingsList"),
    virtualList: (props: Record<string, any>) => ({ type: "virtualList", props, children: [] }),
  }
  return fake as unknown as Ui
}

/** What a view returned, as the plain object the fake built. */
export const node = (value: unknown) => value as FakeNode

/** The node and every node under it, depth first. */
export const walk = (root: FakeNode): FakeNode[] => [root, ...root.children.flatMap(walk)]

/** The node with `key` under `root`, if any. */
export const byKey = (root: FakeNode, key: string) => walk(root).find((each) => each.props.key === key)

/** Wednesday, December 16, 2026, at 14:32 local time. */
export const NOW = new Date(2026, 11, 16, 14, 32).getTime()

/**
 * English texts the way the app's `I18n` gives them: plural forms by `count`, `{{name}}`
 * placeholders, and dates as "14:32" today or "Dec 15" another day.
 */
export function fakeTexts(now = NOW, locale: () => keyof typeof messages = () => "en"): Texts {
  return {
    t(key, args = {}) {
      const dictionary = messages[locale()] as Record<string, string>
      const count = args.count
      const plural = typeof count === "number" ? dictionary[`${key}.${count === 1 ? "one" : "other"}`] : undefined
      const text = plural ?? dictionary[key] ?? key
      return text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => (args[name] === undefined ? "" : String(args[name])))
    },
    number: (n) => String(n),
    date: {
      date(ms, style) {
        const at = new Date(ms)
        const time = `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`
        const day = `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][at.getMonth()]} ${at.getDate()}`
        if (style === "time") return time
        if (style === "monthDay") return day
        if (style === "monthDayYear") return `${day}, ${at.getFullYear()}`
        if (style === "monthDayTime") return `${day}, ${time}`
        return `${day}, ${at.getFullYear()}, ${time}`
      },
      relativeDay: (days) => (days === 0 ? "Today" : days === -1 ? "Yesterday" : null),
    },
    now: () => now,
  }
}
