// The rows Waypoints adds to a message's menu. On a question: "Message #7", one row per mark colour
// plus "Remove mark", and "Use again". On a reply: the mark rows, for the question it answers. The
// app's message menu takes no submenu, so the colours are flat rows.
import { MARK_COLORS, markKey, type MarkColor } from "../model/marks"
import type { MessageID } from "../model/types"
import type { Feed } from "../source/feed"
import { safeID, shape } from "../source/messages"
import type { Ui } from "../view/ui"
import { relabelled, type Parts } from "./contributions"
import { guard } from "../guard"
import type { MarkStore } from "./marks"
import type { Replies } from "./replies"
import type { Reuse, ReuseState } from "./reuse"
import { shownList, type SessionTracker } from "./session"

export interface MenuDeps {
  ui: Ui
  feed: Feed
  session: SessionTracker
  marks: MarkStore
  replies: Replies
  reuse: Reuse
  parts: Parts
}

/** The user message a menu marks, in the routed session, and its session's key in the marks book. */
interface Target {
  key: string
  id: MessageID
}

export function addMenus(ctx: WindowContext, deps: MenuDeps): void {
  const { ui, feed, session, marks, replies, reuse, parts } = deps
  // Each part gets the services it needs inside its own guard: one that fails leaves the rest of the window working.

  // The number only when the complete list knows it: never in a subagent's session or before the list is there.
  parts.add("menu.number", () => {
    const i18n = ctx.GetService("I18n")
    ctx.AddSlot({
      id: "number",
      at: "session.message.menu",
      render: (_view, props) =>
        guard(
          "menu.number",
          () => {
            const shown = shownList(feed, session)
            const id = props?.messageId
            if (props?.role !== "user" || !shown || props.sessionId !== shown.sessionID || typeof id !== "string") return null
            const number = shown.model.numbers.get(id)
            return number === undefined ? null : ui.text(i18n.T("menu.number", { number: i18n.Number(number) }), { color: "text-weak" })
          },
          null,
        ),
    })
  })

  /**
   * Marking needs no number, only the routed session's key: it works in a subagent's session too.
   * A colour is offered only on a message the complete list keeps (a question or a queued prompt):
   * marks are pruned against that list, and a mark it does not keep would go without a word.
   */
  const keeps = (target: Target) => {
    const state = feed.state()
    return state.status === "ready" && state.sessionID === session.current()?.id && state.existing.has(target.id)
  }
  /** The question a reply answers: none when the app has not loaded both, or for a prompt still queued, which has no reply yet. */
  const answered = (reply: MessageID) => {
    const question = replies.questionOfStep(reply)
    const state = feed.state()
    const queued = state.status === "ready" && state.model.items.some((item) => item.kind === "pending" && item.id === question)
    return queued ? undefined : question
  }
  const targetOf = (messageId: unknown, context: unknown): Target | undefined => {
    const message = shape(context)
    const current = session.current()
    const id = safeID(messageId)
    if (current === undefined || message?.sessionId !== current.id || id === undefined) return undefined
    const question = message.role === "user" ? id : message.role === "assistant" ? answered(id) : undefined
    return question === undefined ? undefined : { key: markKey(current.server, current.id), id: question }
  }
  const markOf = (target: Target) => marks.of(target.key).marks[target.id]
  const mark = (messageId: unknown, context: unknown, color: MarkColor | undefined) =>
    guard(
      "menu.mark",
      () => {
        const target = targetOf(messageId, context)
        // Removing is always allowed; a colour only where the mark will be kept.
        if (target && (color === undefined || keeps(target))) marks.set(target.key, target.id, color)
      },
      undefined,
    )

  parts.add("menu.marks", () => {
    const i18n = ctx.GetService("I18n")
    relabelled("menu.marks", i18n, (into) => {
      MARK_COLORS.forEach((color, order) =>
        into.push(
          ctx.AddMenuItem({
            menu: "session.message",
            id: `mark.${color}`,
            title: i18n.T(`menu.mark.${color}`),
            order,
            when: (id, context) =>
              guard(
                "menu.when",
                () => {
                  const target = targetOf(id, context)
                  return target !== undefined && keeps(target)
                },
                false,
              ),
            // The colour the message already has is shown, disabled.
            enabled: (id, context) =>
              guard(
                "menu.when",
                () => {
                  const target = targetOf(id, context)
                  return target !== undefined && markOf(target) !== color
                },
                true,
              ),
            run: (id, context) => mark(id, context, color),
          }),
        ),
      )
      into.push(
        ctx.AddMenuItem({
          menu: "session.message",
          id: "unmark",
          title: i18n.T("mark.remove"),
          order: MARK_COLORS.length,
          when: (id, context) =>
            guard(
              "menu.when",
              () => {
                const target = targetOf(id, context)
                return target !== undefined && markOf(target) !== undefined
              },
              false,
            ),
          run: (id, context) => mark(id, context, undefined),
        }),
      )
    })
  })
  // "Use again" on a question of the routed session while its composer is on screen; the one
  // with attachments says they stay behind. Only one of the two rows shows at a time.
  parts.add("menu.reuse", () => {
    const i18n = ctx.GetService("I18n")
    // Without a composer service the part fails here, on its own, and `diagnose` names it.
    if (typeof ctx.GetService("Composer").InsertText !== "function") throw new Error("The composer cannot take text")
    const rows: [id: string, title: string, state: ReuseState][] = [
      ["reuse", "menu.reuse", "ready"],
      ["reuse.files", "menu.reuse.files", "ready-without-files"],
    ]
    relabelled("menu.reuse", i18n, (into) => {
      for (const [id, title, state] of rows)
        into.push(
          ctx.AddMenuItem({
            menu: "session.message",
            id,
            title: i18n.T(title),
            order: MARK_COLORS.length + 1,
            when: (messageId, context) =>
              guard(
                "menu.when",
                () => {
                  const message = shape(context)
                  const sessionID = message?.sessionId
                  const target = safeID(messageId)
                  return message?.role === "user" && typeof sessionID === "string" && target !== undefined && reuse.state(sessionID, target) === state
                },
                false,
              ),
            // Only in the session the menu was opened on: `run` does nothing once another is routed.
            run: (messageId, context) => {
              const asked = guard("menu.reuse.run", () => ({ target: safeID(messageId), sessionID: safeID(shape(context)?.sessionId) }), undefined)
              return asked?.target === undefined || asked.sessionID === undefined ? undefined : reuse.run(asked.sessionID, asked.target)
            },
          }),
        )
    })
  })
}
