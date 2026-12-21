// The plain data Waypoints works with. Nothing here depends on Solid, the DOM or
// OpenCode's packages, so the terminal part can reuse it.

export type MessageID = string

/** A message the user sent, as far as Waypoints needs it. */
export interface UserInput {
  id: MessageID
  /** Milliseconds; for a prompt sent while the agent was busy, the time it was delivered. */
  created: number
  text: string
  /** What the user typed, when the stored text is an expanded command or similar. */
  displayText?: string
  /** Number of attached files. */
  files: number
}

export interface CompactionInput {
  id: MessageID
  created: number
  status: "running" | "completed" | "failed"
  reason: "auto" | "manual"
}

/** A prompt that is still in the session's inbox. */
export interface PendingInput {
  id: MessageID
  delivery: "steer" | "queue"
  text: string
}

export interface ModelInput {
  /** In transcript order. Never sorted by id: ids do not follow the transcript in every session. */
  users: readonly UserInput[]
  compactions: readonly CompactionInput[]
  pending: readonly PendingInput[]
  /** The boundary of a staged revert: messages from it on are hidden, not deleted. */
  revertMessageID?: MessageID
  /** A subagent session: its "user" messages come from the parent agent. */
  child: boolean
}

export type Item =
  | { kind: "waypoint"; id: MessageID; number: number; created: number; preview: string; files: number }
  | { kind: "pending"; id: MessageID; delivery: "steer" | "queue"; preview: string }
  | { kind: "compaction"; id: MessageID; created: number; status: "running" | "completed"; reason: "auto" | "manual" }

/** A numbered message of the user. */
export type Waypoint = Extract<Item, { kind: "waypoint" }>

export interface Model {
  /** Waypoints with compaction marks between them, then pending prompts. */
  readonly items: readonly Item[]
  /** How many numbered waypoints there are. */
  readonly count: number
  /** The number of each waypoint, by message id. */
  readonly numbers: ReadonlyMap<MessageID, number>
  /** Each waypoint, by message id: the same items `items` has. */
  readonly waypoints: ReadonlyMap<MessageID, Waypoint>
}
