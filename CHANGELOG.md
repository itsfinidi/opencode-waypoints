# Changelog

## [0.1.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.1.0) — Numbered squares for the messages you sent

The first version, for OpenCode Desktop 2.5.1 or later.

- A strip of numbered squares beside the conversation, one for each message you
  sent. The square of the message being read is highlighted and kept in the
  middle of the strip.
- Click a square to jump to its message, also when it is in history that was
  not loaded yet. A second click, Esc or the mouse wheel cancels a jump.
- The same number next to each of your messages.
- Marks in five colours, kept for each session, and a ★ square that shows only
  the marked messages.
- A ↩ square that returns to the place you were reading, at the same height.
- A preview with the time, your text and the start of the reply.
- A line where the context was compacted.
- Two settings and three commands. The interface follows the language of the
  app: English, Spanish, French, German, Italian, Portuguese (Brazil),
  Simplified Chinese, Japanese and Korean.
- A local installer, `node scripts/install.mjs`, that previews the change,
  keeps comments and other plugins and saves a backup.

### Compatibility

Linux, OpenCode Desktop 2.5.1, disposable profile and sample sessions answered
by a fake model: a helper plugin ran the checks in `dev/check/` inside the real
app, with simulated gestures. Not checked: everyday use in a real profile,
sessions answered by a real model, Windows, macOS, light themes, right-to-left
languages, remote servers and forked sessions. Windows and macOS run the
automated tests only.

Waypoints relies on internal parts of OpenCode Desktop for the strip, the
numbers and the jump. If a future OpenCode changes one, that part hides and
"Waypoints: diagnostics" says which.
