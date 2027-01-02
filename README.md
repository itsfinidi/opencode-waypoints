<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>A numbered square for every message you sent. Click one to jump back to it.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode Desktop ≥ 2.6.1" src="https://img.shields.io/badge/OpenCode_Desktop-%E2%89%A5_2.6.1-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Waypoints 0.10 needs OpenCode Desktop 2.6.1 or later, and OpenCode 2.6.6 or later in the terminal.** With OpenCode Desktop 2.5.1, [stay on Waypoints 0.2.1](#desktop-2-5-1).

An unofficial plugin for OpenCode Desktop, and for OpenCode in the terminal too: one numbered square per message you sent, so the question from an hour ago is one click away. It only reads your session; it never sends, rewinds or deletes anything.

<img width="100%" src=".github/assets/waypoints.gif" alt="Jump to prompt 4, return to where you were reading, preview prompt 7 and filter the strip to show only marked prompts.">

<details>
<summary>View a still screenshot</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/hero-dark.png">
  <img width="100%" alt="A sample session in OpenCode Desktop with the strip of numbered squares in the middle of the session's header: ↩ before it, squares 5 and 7 marked green and purple, a short line after 5 where the context was compacted, an ellipsis in place of 8 and 9, then 10, and ★ after it. Under each reply, ↑ #4 · 10:42 gives the message it answers and when it was sent" src="docs/screenshots/en/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="The strip after a jump, with ↩ before the first square" src="docs/screenshots/en/jump.png">

**Jump and come back**<br>
Click a square to go to that message; ↩ brings you back.

</td>
<td width="50%">

<img width="400" alt="The preview card of message 7: the name of its mark, the question and the start of the assistant's reply" src="docs/screenshots/en/preview.png">

**Preview**<br>
Your message and the start of the reply, without leaving your place.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="The ★ filter on: only the marked squares 5, 7 and 8 are left in the strip" src="docs/screenshots/en/marks.png">

**Marks and ★**<br>
Five colours to mark a message, and a name if you like. ★ shows only the marked ones.

</td>
<td width="50%">

<img width="400" alt="Under a reply, ↑ #2 · 10:42" src="docs/screenshots/en/time.png">

**Number and time**<br>
Under each reply: which message it answers, and when you sent it.

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="The menu of square 7: Message #7, Mark, Add a name…, Remove mark and Use again" src="docs/screenshots/en/reuse.png">

**Use again**<br>
Your message back in the box where you type. Nothing is sent.

</td>
<td width="50%">

<img width="400" alt="A short line after square 2 for a compaction, and two dots after 3 where today starts" src="docs/screenshots/en/days.png">

**Days and compactions**<br>
Two dots for a new day, a short line for a compaction.

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="The menu of the line after square 5, where the context was compacted: Remind the agent of what is marked (1)" src="docs/screenshots/en/remember.png">

**Remind the agent**<br>
After a compaction, your marked messages back in the box where you type. Nothing is sent.

</td>
</tr>
</table>

## Install · v0.10.1

**Already have Waypoints?** For npm, run `opencode plugin update opencode-waypoints` instead. For a GitHub tag or a local copy, first remove it: your command with `remove` instead of `add`, or its path in `opencode.json(c)`.

```sh
opencode plugin add opencode-waypoints
```

Enable it when OpenCode Desktop asks; it requests no capability. Or, to pin this release:

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>Local folder, ZIP or by hand</strong></summary>

1. Extract the [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) to a permanent folder or clone the repository. The built plugin is included; no npm install is needed.

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. In that folder, run the installer (Node.js 24 or newer). Review the preview and confirm.

   ```sh
   node scripts/install.mjs
   ```

   It keeps your other plugins and comments, never adds a second copy, replaces another Waypoints entry and saves a `.waypoints-backup-<date>` copy next to the file it changes.

   **By hand, or without Node.js:** Add the absolute path of the folder containing `package.json` to `plugins` in `~/.config/opencode/opencode.json` or `~/.config/opencode/opencode.jsonc` (`~` denotes your home directory). Keep existing entries. Replace the sample path with yours.

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. Restart OpenCode Desktop if the strip does not appear, and enable the plugin when asked. A second folder with the same files loaded without asking again; after the files change, OpenCode Desktop may ask again. To upgrade, replace the old path instead of loading two copies. The plugin ID is `opencode-waypoints`.

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 no longer loads Waypoints 0.2.1 and earlier versions, and Waypoints 0.10 does not load in OpenCode Desktop 2.5.1. There, remove any other Waypoints entry and pin version 0.2.1 with **one** of these commands, and do not update that entry:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>Update or uninstall</strong></summary>

One global entry adds the plugin to every window. To uninstall, replace `add` with `remove` in the command you used; for a local copy, remove its path from `opencode.json(c)`.

A GitHub entry stays on its tag. To move it to a newer release, remove it and add the new tag.

An npm entry stays on the version it installed until you update it:

```sh
opencode plugin update opencode-waypoints
```

If you are switching from a local copy, remove its path from `opencode.json(c)` first. After an update, OpenCode Desktop may ask again whether to enable the plugin; the dialog lists only the interface and read-only access every plugin has.

</details>

## Use

- **Click** a square to jump to its message.
- **↩** takes you back.
- **Rest the pointer** on a square for a preview.
- **Right-click** a square or one of your messages to mark it or use it again. Right-click a reply to mark the message it answers.
- **The command palette** lists the six Waypoints commands.

<details>
<summary><strong>Full guide: strip, numbers, marks, Use again, remind the agent, find, compaction, days</strong></summary>

#### The strip

Open a session where you sent at least two messages. The strip is a row of squares in the middle of the session's header, oldest message first. When it does not fit there (a long title, the side panel open in a small window, the tabs on the left), it goes beside the header's buttons, with fewer squares if need be. In a narrow window it is a column at the right edge of the window instead. The square of the message you are reading is highlighted; the coloured squares are marks. A long session is cut like the page numbers of a table: the strip shows the first message, the last one and those around the one you are reading, with **…** in place of the rest. Click a **…** to see the messages it hides; the mouse wheel does not move the strip, nor the conversation while the pointer is on a square. The strip follows your reading again when you scroll the conversation. The dots of a **…** take the colours of the marks it hides. Rest the pointer on it to see how many marked messages and compactions are inside and, in a session of several days, the dates it covers.

- **Jump:** Click a square. The conversation goes to that message, even when it is far back in history that was not loaded yet. The square blinks while Waypoints looks for the message; if it cannot be reached within a few seconds, a short notice says so.
- **Go back:** After a jump, **↩** appears at the start of the strip. It takes you back to the start of the message you were reading, not to the exact place on the screen. It remembers the last 20 jumps of each session until you close the window.
- **Preview:** Rest the pointer on a square to see the number, time, start of your message and attachment count. The card also shows the start of the reply if OpenCode has loaded it or Waypoints still has the excerpt in memory. For older messages you may need to jump there first. If its mark has a name, the name comes first.
- **Keyboard:** Run **Waypoints: go to the strip** from the command palette. Then use the arrow keys, **Home** and **End** to move between squares and **Enter** to jump. Waypoints draws its own ring around the square the keyboard is on.

#### Numbers and time

The number is the position of the message among yours in that session, starting at 1. It does not change when older history loads or when the context is compacted. If you rewind and send something else, the rewound messages are deleted and their numbers are used again.

Under each reply, **↑ #7 · 4:37 PM** says which of your messages it answers and the time you sent it, by this computer's clock; on another day it also shows the date, and in another year the year. Right-click one of your messages and its menu shows its number, **Message #7**. A message with only attachments counts. A message still waiting in the queue does not: it shows as a dimmed square without a number until it is delivered.

#### Marks

Right-click a square and choose one of five colours under **Mark**. In the conversation, right-click one of your messages and choose a row such as **Mark red**. The square takes that colour. Choose **Remove mark** in either menu to clear it. When a session has marks, **★** at the end of the strip shows only the marked messages; click it again to see all of them. A screen reader is also told the colour: **Message 7, marked red**.

Right-click a reply to mark the message it answers: it is the same mark, on the same square. The rows appear when OpenCode has loaded both. To note what a mark is for, right-click its square and choose **Add a name…**: up to 60 characters, such as “Decision: use the cache”. The name comes first in the preview card, and a screen reader is told it after the colour. **Change the name…** changes it, and saving it empty removes it. A new colour keeps the name; **Remove mark** removes both. Names are stored with the marks, on this computer.

Marks are kept for each session and follow the message, not its number. OpenCode Desktop stores them on this computer for every window, and they are not copied to a forked session. Marks made with Waypoints 0.2 do not carry over to later versions.

#### Use again

The menu of a square and the menu of your messages in the conversation also have **Use again**. It puts the text of that message in the box where you type, where the cursor is, and moves the keyboard there, so you can change it before you send it. If what you had written does not end in a space or a line break, a line break goes before the text. Waypoints never sends anything and never replaces or deletes what you had written. Attachments are not copied; for a message that had some, the row reads **Use again (without attachments)**. For a command, you get what you typed. If the message cannot be read, a short notice says so.

It works only in the session you are viewing: in the menu of a square the row is greyed out when it cannot be used. A message with only attachments has no text to use again: its menu in the conversation has no such row, and in the menu of its square the row is greyed out. With Settings open, the strip in the header is not shown; where the strip is at the window's edge, the row in the menu of a square does nothing until you close Settings.

#### Remind the agent

After a compaction the agent keeps a summary, and what you decided may not be in it. Right-click the short line where the context was compacted and choose **Remind the agent of what is marked (2)**: the messages you marked before it go into the box where you type, after a line that says “Keep in mind these earlier messages of mine:”, each with its number, the name of its mark if it has one, and its text. The number in brackets is how many there are. You can change the text before you send it: Waypoints never sends anything and never replaces or deletes what you had written. The row is there only when something is marked before that line. **Waypoints: remind the agent of what is marked**, in the command palette, takes all the marked messages of the session.

Attachments are not copied, and a message with only attachments goes in by the name of its mark. At most the last 20 marked messages go in, and up to 2,000 characters of each; when something is left out, a short notice says so. If one of the messages cannot be read, none goes in.

#### Find a message

Run **Waypoints: find a message…** from the command palette and type a word or a number: the list leaves only the messages that have it. Choose one to jump to it. Waypoints searches the name of the mark and the first 280 characters of each message, not the replies.

#### Compaction

A short line between two squares shows where the context was compacted. Rest the pointer on it to see whether it was automatic or manual, and when. While a compaction is running, its line is dimmed. Compaction never changes a number.

#### Days

Two dots between two squares (a dotted line in a narrow window) show where a new day starts, by this computer's clock. Rest the pointer on them to see the day. A session that fits in one day has none.

</details>

<details>
<summary><strong>Settings and commands</strong></summary>

Open **Settings › Waypoints**: **Ctrl+,** opens Settings on Linux (in OpenCode Desktop 2.6.1 the gear in the window’s top bar does too), and **Waypoints** is a page in its left column. It has two switches:

- **Show the message strip**
- **Show the number on each message** turns **↑ #7 · 4:37 PM** under the replies on and off.

In the command palette (**Ctrl+K** on Linux):

- **Waypoints: show or hide the strip**
- **Waypoints: go back**
- **Waypoints: go to the strip** puts the keyboard on the strip.
- **Waypoints: find a message…** opens a list of your messages to search and jump.
- **Waypoints: remind the agent of what is marked** puts your marked messages in the box where you type.
- **Waypoints: diagnostics** shows which parts of the app the plugin found. Include its text in a bug report.

No command has a shortcut. Assign one in **Settings › Shortcuts**.

</details>

<details>
<summary><strong>What Waypoints does not do</strong></summary>

- It never changes a session. It does not send, rewind, fork or delete anything. **Use again** and **Waypoints: remind the agent of what is marked** only put text in the box where you type; sending it is up to you.
- It makes no network requests of its own. It reads messages from the OpenCode server the session belongs to and nothing else.
- It shows no strip and no numbers in subagent sessions, and no strip in sessions with fewer than two messages of yours.
- In the terminal it has no preview, no names for marks, no **Use again**, no way to remind the agent of what is marked and no number or time under the replies.

</details>

<details>
<summary><strong>Compatibility, limits and what was checked</strong></summary>

Checked on Linux with a disposable profile and sample sessions answered by a fake model: a helper plugin and the app's own inspection interface ran a set of checks inside the real app, first with OpenCode Desktop 2.6.1 and again with 2.6.4, 2.6.6, 2.6.7 and 2.7.0; the checks of this version ran with 2.7.0, and those of the strip's place also with 2.6.1 and 2.6.7. They cover the strip in the session's header (with a long title, with the side panel open, with the tabs on the left, with a long draft, while the agent asks something, and in a window that turns narrow and wide again), Settings with nothing over it, jumping to loaded and unloaded messages, jumping twice to the same message, going back, the keyboard, marks from both menus and after a restart, marking from a reply, the name of a mark (typed, pasted, changed, removed and after a restart), the **★** filter, **↑ #7** under the replies with the time of the message they answer (today, and the date on another day, in English and Spanish), **Use again** from both menus (what you had written stays, the text goes on a line of its own, nothing is sent, and the row for a message with an attachment), **Use again** with Settings open, reminding the agent of what is marked from the compaction line and from the command palette (what you had written stays and nothing is sent), finding a message in a session of 230, compaction, rewinding and sending again, queued messages, a message with only an attachment, subagent sessions, two days in one session, switching sessions quickly, both switches, the six commands, all listed in the command palette and one of them picked from it, the light and dark themes, smooth scrolling in sessions of 230 and 3000 messages, installing the package from a throwaway local npm registry with its consent dialog, and loading a local folder listed in `opencode.json`, added by hand and with the installer. With the command line, `opencode plugin update` and `opencode plugin remove` were also tried against that registry. Version 0.6.0 was also installed from npm and from its GitHub tag in a disposable profile, checking the consent dialog and the strip. The gestures were simulated, not a person's hand. Automated tests simulate the app for everything else.

Not checked: everyday use in a real profile, sessions answered by a real model, Windows, macOS, several servers, right-to-left languages, a screen reader, forked sessions, the app running an updated copy, and themes other than the app's own light and dark. On Windows and macOS only the automated tests run.

OpenCode Desktop's plugin interface is still experimental, and Waypoints reads the messages through the server's own API, which is not part of it. After an OpenCode update a part may stop working: that part hides, the rest keeps working, and **Waypoints: diagnostics** says which one. The plugin's interface is in English, Spanish, French, German, Italian, Portuguese (Brazil), Simplified Chinese, Japanese and Korean, and follows the language of the app. The guides in other languages were translated without a native speaker's review; corrections are welcome.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## In the terminal

In OpenCode's terminal (OpenCode 2.6.6 or later), Waypoints shows the same numbers as a grid in the sidebar. The install above covers it.

<img width="100%" alt="A sample session in OpenCode's terminal. In the sidebar on the right, under Context, the Waypoints grid: 1 to 3 under yesterday and 4 to 10 under today, with 5 filled in green, 7 in purple and a thin bar after 5 where the context was compacted" src="docs/screenshots/en/terminal.png">

- **Click** a number, or type `/wp 7`, to jump to message 7.
- **Right-click** a number, or type `/wp-mark 7`, to mark it.
- **★** shows only the marked numbers; **↩** takes you back.

<details>
<summary><strong>The terminal: install, use and limits</strong></summary>

#### Install

Any of the ways above puts Waypoints in `opencode.json`, and from there OpenCode Desktop and every terminal connected to that OpenCode server load it. To have it only in the terminal, put the path of a local copy (see **Local folder, ZIP or by hand**) in `plugins` in `~/.config/opencode/cli.json` instead:

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### Use

The grid is in the sidebar, under **Context**, oldest message first, with the numbers OpenCode Desktop shows. Its header reads **Waypoints · 230** once the complete list of the session's messages is known. A marked number is filled with the colour of its mark. In a session of several days, the name of each day goes over its numbers. A thin bar between two numbers shows where the context was compacted: rest the pointer on it to see whether it was automatic or manual, and when. A message with only attachments is grey; one waiting in the queue is a grey dot, without a number. When the numbers do not fit, the grid shows them in pages, with the first and the last message always there: click **‹** for the messages before and **›** for those after. Rest the pointer on an arrow to see which ones it shows. Subagent sessions have no grid.

- **Jump:** Click a number, or type `/wp 7` in the box where you type. You can also type words, such as `/wp cache`: Waypoints goes to the message that has them at its start, or lists them if there are several.
- **Mark:** Right-click a number, or type `/wp-mark 7`. A dialog shows the time and the start of the message, the five colours and **Remove mark**.
- **★** in the header shows only the marked numbers; click it again to see all of them.
- **↩** in the header goes back to the number you jumped to before, or to the end of the conversation after your first jump.
- **Ctrl+P** lists the terminal's commands: **Waypoints: go to message…** and **Waypoints: mark message…** ask for the number, and the first also takes words; **Waypoints: go back**, **Waypoints: show or hide the grid** and **Waypoints: diagnostics** need none.

The texts follow the language your system sets (`LC_ALL`, `LC_MESSAGES` or `LANG`). The terminal's own words, such as **Jump to message**, are in English.

#### Limits

- At 120 columns or less the terminal hides its sidebar, and the grid with it. Press **Ctrl+X**, then **B**, to show it. The terminal saves this choice in its `cli.json` and keeps it for every session, also in a wider window: press the same keys to change it. `/wp 7` and `/wp-mark 7` work with the sidebar hidden.
- A message with only attachments cannot be reached: a click on its number opens the terminal's **Jump to message** instead, with a short notice. Waypoints does the same whenever it cannot be sure to land on the right message.
- **↩** knows only the jumps made with Waypoints, not where you scrolled by hand.
- Marks made in the terminal are kept on the computer where it runs, apart from those of OpenCode Desktop: a number marked in one is not marked in the other.
- There is no preview, no names for marks, no **Use again**, no way to remind the agent of what is marked, no number or time under the replies, and no highlight on the message you are reading.
- It needs OpenCode 2.6.6 or later in the terminal.
- With Waypoints in `opencode.json`, the terminal loads it as well, also when an update brings the terminal part, and it does not ask first: the terminal has no consent dialog for plugins. **Waypoints: show or hide the grid** hides the grid.

Checked in OpenCode 2.7.0's terminal on Linux, run headless in a disposable profile with sample sessions answered by a fake model: the grid in sessions of 2, 30 and 230 messages, clicks and `/wp` near the start, the middle and the end, the first jump in a terminal just opened, in a session with markdown replies and a compaction summary, the command palette opened right after a jump (it stays open), a jump picked in the command palette, a message with only an attachment, marks from a right click and from `/wp-mark` that stay after a restart, **★**, **↩**, the compaction bar and its text, the names of the days, the arrows and their text, a narrow and a short terminal, a subagent session, queued messages, Waypoints in `opencode.json`, in `cli.json` and installed from a throwaway local npm registry, a local copy (ZIP or clone) in either file, the Spanish texts, `/wp` with words (one message, several and none), and that no session changes. Version 0.6.0 was also installed from npm and from its GitHub tag, checking the grid, jumps by clicking a number and **Waypoints: diagnostics**, plus `opencode plugin remove` for npm. The clicks and keys were simulated. Not checked: Windows, macOS, a real model, a server on another computer, and themes other than the default one.

</details>

## Project

[Changelog](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>Activity</strong></summary>

[Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
