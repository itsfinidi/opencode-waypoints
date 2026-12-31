// Whether the end of a reply is on screen. The app says only which message is at the top of the
// conversation, and nothing while one long reply goes by, so the end of the conversation cannot be
// told from the middle of the reply before. An empty list of one row under a reply can: the app
// says when a list inside the conversation shows its rows and when it stops.
import type { FeedDeps } from "../source/feed"
import type { MessageID } from "../model/types"
import { safeID } from "../source/messages"
import type { Ui } from "../view/ui"
import { guard } from "../guard"
import type { Replies } from "./replies"
import type { SessionTracker } from "./session"

/** How long a list still there gets to say again where it is, in seconds. */
const ANSWER_SECONDS = 0.3
/** After what the app and the other plugins draw under a reply. */
const ORDER = 1000

/** On screen, or past the foot or the top of it. */
export type Where = "seen" | "below" | "above"

export interface Ends {
  /** Where the end of the last reply to `question` is; undefined when it has none or nobody said. */
  of(question: MessageID): Where | undefined
  /** The questions whose replies are watched. */
  watch(questions: readonly MessageID[]): void
  /**
   * Asks every end again and forgets those that do not answer. A jump can take a reply out of the
   * conversation's drawing at once, and then nothing says that its end is no longer on screen.
   */
  ask(): void
  onChange(listener: () => void): void
}

export interface EndsDeps {
  ui: Ui
  session: SessionTracker
  replies: Replies
  delay: FeedDeps["delay"]
}

export function trackEnds(ctx: WindowContext, { ui, session, replies, delay }: EndsDeps): Ends {
  /** By the reply's id, and in which round of questions it was said. */
  const said = new Map<MessageID, { question: MessageID; where: Where; round: number }>()
  const listeners: (() => void)[] = []
  const redraw = ctx.CreateSignal()
  let watched: readonly MessageID[] = []
  let round = 0
  let waiting: { cancel(): void } | undefined

  const notify = () => {
    for (const listener of listeners) guard("ends.listener", listener, undefined)
  }
  const stop = () => {
    guard("ends.ask", () => waiting?.cancel(), undefined)
    waiting = undefined
  }
  session.onChange(() => {
    stop()
    said.clear()
    watched = []
    round++
    redraw.Fire()
  })
  replies.onChange(() => redraw.Fire())
  ctx.Disposing.Connect(() => guard("ends.dispose", stop, undefined))

  guard(
    "ends.slot",
    () =>
      ctx.AddSlot({
        id: "end",
        at: "session.message.footer",
        order: ORDER,
        render: (view, props) =>
          guard(
            "ends.render",
            () => {
              redraw.Version()
              const reply = safeID(props?.messageId)
              if (reply === undefined || props?.sessionId !== session.current()?.id || typeof ui.virtualList !== "function") return null
              const question = replies.questionOf(reply)
              if (question === undefined || !watched.includes(question)) return null
              const mine = round
              return view.Memo(`end:${reply}`, `${mine}:${question}`, () =>
                ui.box({ key: "end", w: 0, h: 1 }, [
                  ui.virtualList!({
                    // Another key is another list, which says where it is as soon as it is drawn.
                    key: `end:${mine}`,
                    w: 1,
                    h: 1,
                    count: 1,
                    estimatedRowHeight: 1,
                    version: 0,
                    scrollY: false,
                    renderRow: () => ui.box({ w: 1, h: 1 }),
                    onVisibleRows: (event) =>
                      guard(
                        "ends.visible",
                        () => {
                          const { first, last } = event ?? {}
                          if (mine !== round || typeof first !== "number" || typeof last !== "number") return
                          // `last` is the row after the last one shown: with none shown, both are the side it is on.
                          const where = last > first ? "seen" : first > 0 ? "above" : "below"
                          const before = said.get(reply)
                          said.set(reply, { question, where, round: mine })
                          if (before?.where !== where) notify()
                        },
                        undefined,
                      ),
                  }),
                ]),
              )
            },
            null,
          ),
      }),
    undefined,
  )

  return {
    of(question) {
      // A question can have several replies; the server hands out ids in ascending order.
      let last: MessageID | undefined
      for (const [reply, each] of said) if (each.question === question && (last === undefined || reply > last)) last = reply
      return last === undefined ? undefined : said.get(last)!.where
    },
    watch(questions) {
      if (questions.length === watched.length && questions.every((id, index) => id === watched[index])) return
      watched = [...questions]
      for (const [reply, { question }] of said) if (!watched.includes(question)) said.delete(reply)
      redraw.Fire()
    },
    ask() {
      stop()
      round++
      redraw.Fire()
      waiting = guard(
        "ends.ask",
        () =>
          delay(ANSWER_SECONDS, () => {
            waiting = undefined
            const before = said.size
            for (const [reply, each] of said) if (each.round !== round) said.delete(reply)
            if (said.size !== before) notify()
          }),
        undefined,
      )
    },
    onChange: (listener) => void listeners.push(listener),
  }
}
