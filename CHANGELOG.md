# Changelog

## [0.10.1](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.10.1) — The right square at the end of the conversation

In OpenCode Desktop:

- The last message is the one selected whenever the end of the conversation is on
  screen. After sending a message, scrolling up skipped the square of the message
  before it, and back at the end that one stayed selected instead of the last.
- Clicking a square near the end selects it even when the conversation has no
  room to put its message at the top.
- The strip goes back to the middle of the header when the side panel closes. It
  stayed beside the header's buttons until the session, the window or the panel
  changed.

Known limit: when the last replies are so short that they fit on one screen,
scrolling up can go from the last square to the one of the message at the top
without selecting those in between.

Nothing changes in the terminal.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.10.1`.

## [0.10.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.10.0) — Remind the agent of what you marked, and find a message

In OpenCode Desktop:

- **Remind the agent of what is marked.** After a compaction, right-click its
  line: the messages you marked before it go into the box where you type, each
  with its number, the name of its mark and its text. What you had written stays,
  and nothing is sent. The command of the same name takes all the marked messages
  of the session. At most the last 20 go in, up to 2,000 characters of each, and
  a notice says when something is left out.
- **Find a message.** "Waypoints: find a message…", in the command palette, lists
  your messages and filters them as you type, by the name of the mark and the
  start of the message.

In the terminal:

- `/wp` takes words too: `/wp cache` goes to the message that has them at its
  start, or lists them if there are several.

Safer:

- An empty or unreadable answer from the server no longer clears marks or their
  names. We know of no case where it happened.
- Control characters, zero-width spaces and the characters that turn the
  direction of the text around are taken out of previews and of the names of
  marks.
- The npm package is now built from the version's tag on GitHub, and npm shows
  the commit it comes from.

The guides in other languages were translated without a native speaker's review.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.10.0`.

## [0.9.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.9.0) — The strip goes in the header, and a clearer grid in the terminal

In OpenCode Desktop:

- The strip is now in the session's header, in its middle, oldest message first.
  Beside the text it could cover part of a wide table; in the header it covers
  nothing.
- It looks like one piece: only the message you are reading and the marked ones
  have a box of their own. ↩ goes before it and ★ after it.
- When it does not fit in the middle (a long title, the side panel open in a
  small window, the tabs on the left), it goes beside the header's buttons, with
  fewer squares if need be. In a narrow window it is still a column at the
  window's right edge.
- A compaction is a short line between two squares, and a new day is two dots.
  The dots of "…" still take the colours of the marks it hides; its days and
  compactions are now only in its hover text.
- Cards and hover texts open below the strip. The left and right arrow keys move
  along it too.

In the terminal:

- The numbers have no brackets and stand in straight columns. A mark fills its
  number with its colour.
- A compaction is a thin bar between two numbers; rest the pointer on it for its
  text. In a session of several days, the name of each day goes over its numbers.
- ‹ and › turn the pages of a session that does not fit, in place of "[ … ]".
  Rest the pointer on one to see which messages it shows.
- The title stands out like the sidebar's own, with ★ and ↩ at the end of its
  line.
- From message 100 on, a row has six numbers instead of seven, so a long session
  may need one more page.

The guides in other languages were translated without a native speaker's review.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.9.0`.

## [0.8.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.8.0) — The strip goes in the conversation

- In OpenCode Desktop, the strip is now right beside the conversation's text, on
  its left, instead of at the window's right edge. It stays there when the side
  panel opens, and it moves up when the box where you type grows or a terminal
  opens at the bottom. While the agent waits for your answer to a question, it
  sits right above the question.
- The squares are a little smaller there (16 points), so they fit in the margin
  beside the text. The preview cards and the hover texts open to the right.
- The strip keeps its own column at the window's right edge in a narrow window,
  and in OpenCode Desktop before 2.6.4, which has no place for it in the
  conversation.
- "Waypoints: diagnostics" says where the strip is.
- A preview card can no longer come back under the menu of a square.
- Paging with "…" is steady. The "…" you click stays under the pointer, whatever
  lines the new page has. At the first or the last page a message takes its
  place, and a click too many there no longer jumps to it.
- The page you went to stays when the pointer leaves the strip, until you move
  the conversation.
- The dots of "…" are in the middle of their square.
- A square's preview card always opens again. Until now, one that Escape closed,
  or that you had looked at before pressing Escape or changing session, stayed
  away until OpenCode restarted.
- The text of a compaction line, a day line or a "…" shows at once, like the
  cards. Before, it took half a second, and it did not come back after a click or
  Escape.
- Two things to know: the conversation is 8 points shorter, and the top of the
  strip can go over the session's header while a question with many options is
  open.
- The terminal does not change.
- The guides in other languages were translated without a native speaker's
  review.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.8.0`.

## [0.7.1](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.7.1) — A clearer page on npm

- The package's page on npm now shows pictures and describes what 0.7 brought:
  marks with a name, and marking from a reply. It also says what the terminal
  leaves out.
- The package has keywords, so a search on npm can find it.
- Nothing changes in OpenCode Desktop or in the terminal: apart from the version
  number, the plugin is the same as 0.7.0.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.7.1`. With 0.7.0 there is no need to.

## [0.7.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.7.0) — Marks with a name, and marking from a reply

- In OpenCode Desktop, a mark can have a name that says what it is for, such as
  "Decision: use the cache". Right-click a marked square and choose "Add a
  name…". It takes up to 60 characters, comes first in the preview card, and
  ends the name a screen reader gets for the square. "Change the name…" changes
  it, and saving it empty removes it. A new colour keeps the name; "Remove mark"
  removes both.
- Right-click a reply to mark the message it answers, in the same five colours.
  It is the same mark, on the same square, whichever step of the reply you
  click. The rows appear when OpenCode has loaded both messages.
- Names are stored on this computer, apart from the colours: an older version
  of Waypoints keeps every mark and shows it without its name.
- The terminal does not change. Its marks have no names.
- The new texts are in the nine languages of the interface. Translations were
  written without a native speaker's review; corrections are welcome.

![The preview card of a sample message, with the name of its mark first: Decision: offline, use the cache](https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v0.7.0/docs/screenshots/en/preview.png)

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.7.0`.

### Compatibility

As before: OpenCode Desktop 2.6.1 or later, and OpenCode 2.6.6 or later in the
terminal. On Linux, in disposable profiles with sample sessions answered by a
fake model, `node dev/check.mjs` ran in OpenCode Desktop 2.6.7, also with a
session of 3000 messages, and `node dev/check-tui.mjs` ran in OpenCode 2.6.7's
terminal, both from a folder. Installing from a throwaway local npm registry was
checked in Desktop, up to the strip appearing. The Desktop checks name, rename
and unname a mark, restart the app, and mark from both steps of a reply in two
steps. Not checked: a screen reader, Windows, macOS, a real model, a server on
another computer, and an app that updates from 0.6.1.

## [0.6.1](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.6.1) — Marks for screen readers

- In OpenCode Desktop, the name a screen reader gets for a marked square now
  says its colour: "Message 7, marked red". Until now it was only "Message 7",
  and the colour was only painted. It is in the nine languages of the
  interface. Translations were written without a native speaker's review;
  corrections are welcome.
- Nothing else changes in OpenCode Desktop or in the terminal.
- The guides say what was checked with OpenCode 2.6.7.

An npm entry moves to it with `opencode plugin update opencode-waypoints`. A
GitHub entry stays on its tag: remove it and add
`github:itsfinidi/opencode-waypoints#v0.6.1`.

### Compatibility

As before: OpenCode Desktop 2.6.1 or later, and OpenCode 2.6.6 or later in the
terminal. On Linux, in disposable profiles with sample sessions answered by a
fake model, `node dev/check.mjs` ran in OpenCode Desktop 2.6.7, also with a
session of 3000 messages and installed from a throwaway local npm registry, and
`node dev/check-tui.mjs` ran in OpenCode 2.6.7's terminal, from a folder, from
that kind of registry and as a local copy. They read the square's name in the
app; no screen reader was used. Not checked: Windows, macOS, a real model, and
a server on another computer.

## [0.6.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.6.0) — Waypoints in the terminal

- Waypoints now works in OpenCode's terminal too, in OpenCode 2.6.6 or
  later: a grid of numbered squares in the sidebar, with the numbers OpenCode
  Desktop shows. Click a square or type `/wp 7` to go to message 7; right-click
  a square or type `/wp-mark 7` to mark it in one of five colours. ★ shows only
  the marked squares, and ↩ goes back to the square you jumped to before. A
  dotted line shows where a new day starts, and a solid one where the context
  was compacted.
- It does less than in OpenCode Desktop: no preview, no "Use again", and no
  number or time under the replies. At 120 columns or less the terminal hides
  its sidebar; Ctrl+X, then B, shows it, and the terminal keeps that choice for
  every session. A message with only attachments cannot be reached, and when
  Waypoints cannot be sure a jump lands on the right message, it opens the
  terminal's own "Jump to message" instead. ↩ does not know where you scrolled
  by hand. Marks made in the terminal are kept apart from those of OpenCode
  Desktop.
- If Waypoints is in your `opencode.json`, the terminal loads its new part as
  soon as you update, and does not ask first: the terminal has no consent
  dialog for plugins. "Waypoints: show or hide the grid" hides the grid. To
  have Waypoints only in the terminal, list the path of a local copy in
  `plugins` in `~/.config/opencode/cli.json` instead.
- The ten guides have a section on the terminal, with a picture in each
  language, and the terminal's texts are in the nine languages of the
  interface. Translations were written without a native speaker's review;
  corrections are welcome.

![A sample session in OpenCode's terminal, with the Waypoints grid in the sidebar: squares 1 to 10, a dotted line marked today, a solid line where the context was compacted, and squares 5 and 7 marked green and purple](https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v0.6.0/docs/screenshots/en/terminal.png)

Version 0.6.0 is on npm and GitHub. A new install:

```sh
opencode plugin add opencode-waypoints
```

An npm entry moves to it with `opencode plugin update opencode-waypoints`.
Before installing from npm, remove a GitHub-tag entry or a local copy: the
command you used with `remove` instead of `add`, or its path in
`opencode.json(c)`.

### Compatibility

OpenCode Desktop: 2.6.1 or later, as before. `node dev/check.mjs` ran its
checks again in OpenCode Desktop 2.6.6, with the package that carries both
parts. Terminal: OpenCode 2.6.6 or later, the only version tried.
`node dev/check-tui.mjs` ran OpenCode 2.6.6's terminal headless in a
disposable profile, with sample sessions answered by a fake model, and checked
the grid, clicks and `/wp`, the first jump in a terminal just opened on
markdown replies, the command palette opened right after a jump (it stays
open), a jump picked in the command palette, marks after a restart, ★, ↩, the
day and compaction lines, a narrow terminal, a subagent session, queued
messages, and the package in `opencode.json`, in `cli.json` and from a
throwaway local npm registry, and a local copy (ZIP or clone, also with its
`node_modules` installed) in either file. Not checked: Windows, macOS, a real
model, and a server on another computer.

Version 0.6.0 was also installed from npm and from its GitHub tag on Linux, in
a disposable profile, with OpenCode 2.6.6: in OpenCode Desktop, checking the
consent dialog and the strip; in the terminal, checking the grid, jumps by
clicking a square and "Waypoints: diagnostics", plus `opencode plugin remove`
for npm.

## [0.5.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.5.0) — The time under each reply, and Use again

- Under each reply, "↑ #7 · 4:37 PM" now gives the time you sent the message
  it answers, next to its number, by this computer's clock and in the app's
  language. On another day it also shows the date, and in another year the
  year. The switch "Show the number on each message" turns it on and off.
- "Use again", in the menu of a square and in the menu of your messages in the
  conversation, puts the text of that message in the box where you type, where
  the cursor is, so you can change it before you send it. If what you had
  written does not end in a space or a line break, a line break goes before
  the text. Waypoints never sends anything and never replaces what you had
  written. Attachments are not copied: for a message that had some, the row
  reads "Use again (without attachments)". A message with only attachments
  has no text to use again. It works only in the session you are viewing;
  with Settings open, the row in the menu of a square does nothing.
- A shorter README with pictures of the app, taken in each of the nine
  languages of the interface, and the full guide in sections you open when
  you need them. Translations were written without a native speaker's review;
  corrections are welcome.

![Under two replies of a sample session, ↑ #2 · 10:42 AM and ↑ #3 · 10:42 AM, beside the strip of numbered squares](https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v0.5.0/docs/screenshots/en/time.png)

Version 0.5.0 is on npm and GitHub. A new install:

```sh
opencode plugin add opencode-waypoints
```

An npm entry moves to it with `opencode plugin update opencode-waypoints`.
Before installing from npm, remove a GitHub-tag entry or a local copy: the
command you used with `remove` instead of `add`, or its path in
`opencode.json(c)`.

### Compatibility

Requires OpenCode Desktop 2.6.1 or later. Checked on Linux with OpenCode
Desktop 2.6.6, a disposable profile and sample sessions answered by a fake
model: `node dev/check.mjs` ran its checks inside the real app, including the
time under the replies in English and Spanish, Use again from both menus, and
Use again with Settings open. Not checked: everything listed for 0.3.0.

## [0.4.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.4.0) — Preview your message and the reply

Hover over a numbered square to see the start of your message and the
assistant’s reply without losing your place. The card shows the message
number, time and attachment count, with room for three lines of your message
and four lines of the reply. Move to another square to switch cards.

![A sample conversation in Spanish, with the preview in light and dark themes](https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v0.4.0/docs/screenshots/preview.png)

For older messages, you may see just your question until you jump to it.
Waypoints uses replies that Desktop has already loaded. It remembers up to
100 excerpts of completed replies in memory for the current session, each
up to 200 characters. Hovering makes no network requests. Waypoints never
writes these excerpts to disk.

To update an npm installation:

```sh
opencode plugin update opencode-waypoints
```

For a GitHub installation, remove the old pinned entry and add
`github:itsfinidi/opencode-waypoints#v0.4.0`.

### Compatibility

Requires OpenCode Desktop 2.6.1 or later. Tested on Linux with Desktop 2.6.6
in disposable profiles, using sample conversations in light and dark themes.
The strip also worked in a session with 250 replies of 150 KB each.

## [0.3.2](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.3.2) — Works in sessions with long replies

- Waypoints no longer disappears in a session whose replies are very large, such
  as many long tool outputs. It read every reply of the session and went past
  the memory OpenCode Desktop gives each plugin. Once that happened, the strip,
  "↑ #7" and the menu rows were gone in every session until the app restarted.
  It now reads only your messages and the compactions, a few at a time, and
  keeps only what the strip shows. Your messages with pasted images no longer
  weigh on it either.
- "↑ #7" under a reply and the square of the message being read come from the
  part of the conversation the app has loaded. A reply whose message is not
  loaded yet shows no number until it is.
- The mark colours in a message's menu appear once the session's list is
  complete, and only on your messages and queued prompts. "Remove mark" is
  always there for a message that has a mark.

### Compatibility

Linux, OpenCode Desktop 2.6.6, disposable profile and sample sessions answered
by a fake model: `node dev/check.mjs` ran its checks inside the real app, and a
session of 250 replies of 150 KB each, which made 0.3.1 run out of memory, shows
its strip. Not checked: everything listed for 0.3.0.

## [0.3.1](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.3.1) — More room around the lines, and new messages arrive

- The dotted line of a new day and the line of a compaction have room of their
  own between two squares, and the compaction line is easier to see.
- The square of a message you just sent comes into the strip with a short
  effect, and the squares above make room smoothly. Opening a session, paging
  with "…" and the ★ filter show no effect, and neither does anything with
  reduced motion turned on.
- In a short window the strip shows fewer squares, so the lines, ↩ and ★
  always fit.
- The message you just sent is the square selected. Before, the square of the
  message before it stayed selected while its reply still filled the top of the
  screen. The strip follows your reading again once you scroll back.
- A new conversation shows its strip as soon as it has two messages. Before, the
  strip of a new conversation only appeared after leaving it and coming back.
- The guides say that Ctrl+, opens Settings: OpenCode Desktop 2.6.4 has no gear
  in the top bar.

### Compatibility

Linux, OpenCode Desktop 2.6.4, disposable profile and sample sessions answered
by a fake model: `node dev/check.mjs` ran its checks inside the real app. The
entrance effect itself was not observed frame by frame. Not checked: everything
listed for 0.3.0.

## [0.3.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.3.0) — Rebuilt for OpenCode Desktop 2.6, with day lines

OpenCode Desktop 2.6 no longer loads 0.2.1 and earlier versions. This version is
the same strip rebuilt for the plugin system of OpenCode Desktop 2.6.1 or later.
It does not load in OpenCode Desktop 2.5.1, which stays on 0.2.1.

- The strip is a column of its own at the right edge of the window. It never
  covers the conversation, the side panel or Settings.
- The number of a message is no longer drawn next to it. Under each reply,
  "↑ #7" says which of your messages it answers, and the menu of one of your
  messages shows "Message #7".
- Mark a message from its own menu in the conversation, with one row per colour
  and "Remove mark", or from the menu of its square as before.
- A dotted line between two squares marks a new day. A "…" shows what it hides:
  dots in the colours of the marks, a line for a compaction or a new day, and on
  hover the dates it covers.
- The preview is plain text: the number, the time, the start of your message and
  its attachments. It no longer shows the start of the reply.
- "↩" goes back to the start of the message you were reading, not to the exact
  place on the screen.
- The mouse wheel no longer moves the strip: click a "…", or use the keyboard
  after the new command "Waypoints: go to the strip".
- The two switches are on their own page, Settings › Waypoints.
- Marks have no limit of sessions. Marks made with 0.2 do not carry over.
- OpenCode Desktop asks for consent when the plugin is installed, and may ask
  again after an update. Waypoints requests no capability.

To update an npm entry:

```sh
opencode plugin update opencode-waypoints
```

A GitHub entry pinned to `#v0.2.1` stays on that version: remove it and add the
new tag. To stay on OpenCode Desktop 2.5.1, pin 0.2.1 instead:

```sh
opencode plugin add opencode-waypoints@0.2.1
```

### Compatibility

Linux, OpenCode Desktop 2.6.1, disposable profile and sample sessions answered
by a fake model: `node dev/check.mjs` ran its checks inside the real app, with
simulated gestures, found the four commands in the command palette, and
installed the packed archive from a throwaway local registry. In the same kind
of profile, `opencode plugin update` and `remove` worked against that registry
from the command line, and a local folder in `opencode.json` loaded, added by
hand and with `scripts/install.mjs`. Not checked: everyday use in a real
profile, sessions answered by a real model, Windows, macOS, several servers,
right-to-left languages, forked sessions, the install from GitHub, and the app
running an updated copy. Windows and macOS run the automated tests only.

## [0.2.1](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.2.1) — Readable marks and steady keyboard focus

- The number on a marked square, and next to a marked message, is easy to read
  on every colour: dark on red, orange and green, white on blue and purple. The
  colours themselves do not change.
- Keyboard focus no longer ends up on nothing. A square reached with Tab or the
  arrows keeps the strip still, as the pointer over it does, and the strip
  follows the reading again when focus leaves or the mouse is used. Closing the
  mark menu from the keyboard puts focus back on its square. If the focused
  square goes away, focus moves to the nearest one.

To update an npm entry:

```sh
opencode plugin update opencode-waypoints
```

A GitHub entry pinned to `#v0.2.0` stays on that version: remove it and add the
new tag.

## [0.2.0](https://github.com/itsfinidi/opencode-waypoints/releases/tag/v0.2.0) — A short strip on the left, cut like page numbers

The first version on npm.

- A long session no longer makes a long strip. It shows at most nine slots: the
  first message, the last one and those around the one being read, with **…**
  for the rest, like the page numbers of a table.
- Click a **…**, or turn the wheel over the strip, to see the messages it
  hides. The arrow keys walk through every message. The strip follows the
  reading again when the conversation scrolls.
- The strip is on the left of the conversation, centred. In a right-to-left
  interface it is on the right.
- Squares and numbers are a little smaller.
- A mark fills its whole square instead of colouring one edge.
- The ↩ and ★ squares sit above and below the numbers, which no longer move
  when those two come and go.
- Previews are no wider than the free margin beside the text, when there is
  one.

### Moving from 0.1.0

An entry pinned to `#v0.1.0` stays on that version. Remove it and add the new
one:

```sh
opencode plugin remove github:itsfinidi/opencode-waypoints#v0.1.0
opencode plugin add opencode-waypoints
```

### Compatibility

Linux, OpenCode Desktop 2.5.1, disposable profile and sample sessions answered
by a fake model: a helper plugin ran the checks in `dev/check/` inside the real
app, with simulated gestures. Not checked: everyday use in a real profile,
sessions answered by a real model, Windows, macOS, light themes, right-to-left
languages, remote servers and forked sessions. Windows and macOS run the
automated tests only.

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
