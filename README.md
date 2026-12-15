# OpenCode Waypoints

Numbered squares for the messages you sent in a session of [OpenCode Desktop](https://opencode.ai). Click a square to jump to that message.

> **Unofficial plugin.** It is not made or endorsed by the OpenCode team. It uses OpenCode's experimental GUI plugin API and, for jumping, parts of the app that are not a public API, so a new OpenCode release can break it.

## What it does

- **A strip beside the conversation** with one square per message you sent: 1, 2, 3… The square of the message you are reading is highlighted, and the strip scrolls on its own to keep it in the middle.
- **Click to jump.** The message goes to the top of the conversation, also when it is far back in a long session.
- **The same number on the message itself**, so "the 7" means the same thing in both places.
- **Marks.** Right-click a square (or press the context-menu key or `Shift+F10`) to mark it with one of five colours. A `★` square shows only the marked ones. Marks are kept per session.
- **Go back.** After a jump, a `↩` square returns you to where you were reading.
- **Preview.** Rest the pointer on a square to see the time, your message and the start of the reply.
- **Compaction mark.** A line in the strip shows where the context was compacted.

The number is the position of the message among yours in that session. It does not change when older history loads or when the context is compacted. If you rewind and send something else, the rewound messages are deleted and their numbers are used again.

## Requirements

- OpenCode Desktop 2.5.1 or later. Earlier versions are not supported.
- The terminal interface is not supported yet.

## Install from a local folder

The package is not on npm. Clone this repository and add its folder to the `plugins` list of your **global** `opencode.json` (`~/.config/opencode/opencode.json`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["/absolute/path/to/opencode-waypoints"]
}
```

The built file `dist/gui-experimental.cjs` is in the repository, so there is nothing to build. To remove the plugin, delete that line, or turn it off in **Settings › Extensions › Plugins**.

## Settings and commands

In **Settings › General**, under **Waypoints**:

- **Show the message strip**
- **Show the number on each message**

In the command palette:

- **Waypoints: show or hide the strip**
- **Waypoints: go back**
- **Waypoints: diagnostics** — lists which parts of the app the plugin found. Include it in a bug report.

No command has a shortcut by default. Assign one in **Settings › Shortcuts**.

## What it does not do

- It never changes a session: it does not send, rewind, fork or delete anything. It reads your messages and stores its own marks and two settings.
- It sends nothing anywhere. It only talks to the OpenCode server the session belongs to.
- No strip in subagent sessions, in windows narrower than 768 px, or in a session with fewer than two messages of yours.
- Shell commands (`!`) are not numbered.
- Marks are not copied to a forked session.

## How it was checked

- `npm test`: 188 simulated tests.
- `node dev/check.mjs`: 20 checks inside a real OpenCode Desktop 2.5.1 window on Linux, with a disposable profile, a fake model provider and seeded sessions. A helper plugin clicks the squares and reads the result. The gestures are simulated events.

Not checked: use by a person in a real profile, Windows, macOS, light themes, right-to-left languages, remote servers, forked sessions, and any OpenCode version other than 2.5.1.

## Development

Node.js 24 or later.

```sh
npm ci --ignore-scripts
npm test                  # builds dist/gui-experimental.cjs, then runs the simulated tests
node dev/check.mjs        # opens OpenCode Desktop with a disposable profile and checks the plugin in it
```

Commit `dist/gui-experimental.cjs` together with the source it was built from. Everything that depends on OpenCode's internals is in `src/host/`, and `src/host/selectors.ts` holds every selector and command id. The design and the results of the real-client checks are in `docs/superpowers/specs/`.

## License

[MIT](LICENSE)
