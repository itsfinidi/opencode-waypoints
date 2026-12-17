import type { MessageID, ModelInput, PendingInput } from "../model/types"
import { safeID, shape, toCompactionInput, toPendingInput, toUserInput } from "./messages"

/** What numbering depends on besides the message list. */
export interface SessionFacts {
  /** A subagent's session: its "user" messages come from the parent agent. */
  child: boolean
  /** The boundary of a staged revert; absent means nothing is staged. */
  revertMessageID?: MessageID
  /** Prompts still in the inbox, not yet in the message list. */
  pending: readonly PendingInput[]
}

/**
 * The facts of a session from `data` of `GET /api/session/<id>` and of `GET /api/session/<id>/inbox`.
 *
 * A session without `parentID` is not a subagent's; `revert` is there only while a revert is
 * staged. Undefined when either answer is not what the server sends, so the caller shows no
 * numbers rather than doubtful ones.
 */
export function readFacts(session: unknown, inbox: unknown): SessionFacts | undefined {
  const value = shape(session)
  if (!value || typeof value.id !== "string") return undefined
  if (!Array.isArray(inbox)) return undefined
  const parentID = value.parentID
  if ("parentID" in value && typeof parentID !== "string") return undefined
  const pending = inbox.map(toPendingInput).filter((item) => item !== undefined)
  const facts: SessionFacts = { child: typeof parentID === "string" && parentID !== "", pending }
  if ("revert" in value) {
    const revertMessageID = safeID(shape(value.revert)?.messageID)
    if (revertMessageID === undefined) return undefined
    facts.revertMessageID = revertMessageID
  }
  return facts
}

/** What the model needs, from the complete list (oldest first) and the session's facts. */
export function modelInput(messages: readonly unknown[], facts: SessionFacts): ModelInput {
  const input: ModelInput = {
    users: messages.map(toUserInput).filter((user) => user !== undefined),
    compactions: messages.map(toCompactionInput).filter((compaction) => compaction !== undefined),
    pending: facts.pending,
    child: facts.child,
  }
  if (facts.revertMessageID !== undefined) input.revertMessageID = facts.revertMessageID
  return input
}
