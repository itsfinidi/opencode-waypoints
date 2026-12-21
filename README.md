<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>A numbered square for every message you sent. Click one to jump back to it.</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.6.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.4 needs OpenCode Desktop 2.6.1 or later.** OpenCode Desktop 2.6 no longer loads Waypoints 0.2.1 and earlier versions. If you stay on OpenCode Desktop 2.5.1, stay on Waypoints 0.2.1: the last part of the installation below says how.

Long session, and the thing you asked an hour ago is somewhere far above? This unofficial plugin for OpenCode Desktop adds a column of numbered squares at the right edge of the window, one for each message you sent. Click a square and the conversation jumps to that message. Under each reply, **↑ #7 · 4:37 PM** gives the number of the message it answers and the time you sent it, so "the 7" means the same thing in both places. Waypoints only reads your session: it never sends, rewinds or deletes anything. When you ask it to, it can also put one of your messages back in the box where you type.

![A sample session in the dark theme with the strip of numbered squares at the right edge of the window: the ↩ square at the top, three marked squares, an ellipsis in place of two messages, the ★ square, and ↑ #4 under a reply](docs/screenshots/en.png)

*Sample session. The highlighted square is the message being read; the coloured squares are marks.*

## Install · v0.4.0

### Desktop

Choose **one** command. One global entry in `opencode.json(c)` adds the plugin to every window. If you are switching from a local copy, remove its path from `opencode.json(c)` first.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (pinned to this release)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop asks whether to enable the plugin when it first loads it, and may ask again after an update. Waypoints requests no capability: the dialog lists only the interface and read-only access every plugin has.

To uninstall, replace `add` with `remove` in the command you used. The npm entry stays on the version it installed until you update it:

```sh
opencode plugin update opencode-waypoints
```

To move a GitHub entry to a newer release, remove it and add the new tag.

### Local alternative

1. Extract the [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) to a permanent folder or clone the repository. The built plugin is included; no npm install is needed.

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

### OpenCode Desktop 2.5.1

Waypoints 0.4 does not load in OpenCode Desktop 2.5.1. There, remove any other Waypoints entry and pin version 0.2.1 with **one** of these commands, and do not update that entry:

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## Use

### The strip

Open a session where you sent at least two messages. The strip is a narrow column at the right edge of the window, oldest message at the top. It has a column of its own, so it never covers the conversation, the side panel or Settings. The square of the message you are reading is highlighted. A long session is cut like the page numbers of a table: the strip shows the first message, the last one and those around the one you are reading, with **…** in place of the rest. Click a **…** to see the messages it hides; the mouse wheel does not move the strip. The strip follows your reading again when you scroll the conversation. A **…** shows what it hides: its dots take the colours of the marks, a solid line means a compaction and a dotted one a new day. Rest the pointer on it to see how many marked messages and compactions are inside and, in a session of several days, the dates it covers.

- **Jump:** Click a square. The conversation goes to that message, even when it is far back in history that was not loaded yet. The square blinks while Waypoints looks for the message; if it cannot be reached within a few seconds, a short notice says so.
- **Go back:** After a jump, a **↩** square appears at the top of the strip. It takes you back to the start of the message you were reading, not to the exact place on the screen. It remembers the last 20 jumps of each session until you close the window.
- **Preview:** Hover over a square to see the number, time, start of your message and attachment count. The card also shows the start of the reply if OpenCode has loaded it or Waypoints still has the excerpt in memory. For older messages you may need to jump there first.
- **Keyboard:** Run **Waypoints: go to the strip** from the command palette. Then use the arrow keys, **Home** and **End** to move between squares and **Enter** to jump. Waypoints draws its own ring around the square the keyboard is on.

### Numbers

The number is the position of the message among yours in that session, starting at 1. It does not change when older history loads or when the context is compacted. If you rewind and send something else, the rewound messages are deleted and their numbers are used again.

Under each reply, **↑ #7 · 4:37 PM** says which of your messages it answers and the time you sent it; on another day it also shows the date, and in another year the year. Right-click one of your messages and its menu shows its number, **Message #7**. A message with only attachments counts. A message still waiting in the queue does not: it shows as a dimmed square without a number until it is delivered.

### Marks

Right-click a square and choose one of five colours under **Mark**. In the conversation, right-click one of your messages and choose a row such as **Mark red**. The square takes that colour. Choose **Remove mark** in either menu to clear it. When a session has marks, a **★** square at the bottom of the strip shows only the marked messages; click it again to see all of them.

Marks are kept for each session and follow the message, not its number. OpenCode Desktop stores them on this computer for every window, and they are not copied to a forked session. Marks made with Waypoints 0.2 do not carry over to 0.4.

The menu of a square and the menu of your messages in the conversation also have **Use again**: it puts the text of that message where the cursor is in the box where you type and moves the keyboard there, so you can change it before you send it. It never sends anything and never deletes what you had written. Attachments are not copied; for a message that had some, the row reads **Use again (without attachments)**. For a command, you get what you typed. It works only in the session you are viewing: in the menu of a square the row is greyed out when it cannot be used, for example while Settings is open. A message with only attachments has no text to use again. If the message cannot be read, a short notice says so.

### Compaction

A short line between two squares shows where the context was compacted. Rest the pointer on it to see whether it was automatic or manual, and when. While a compaction is running, its line is dimmed. Compaction never changes a number.

### Days

A dotted line between two squares shows where a new day starts, by this computer's clock. Rest the pointer on it to see the day. A session that fits in one day has none.

## Settings and commands

Open **Settings › Waypoints**: **Ctrl+,** opens Settings on Linux (in OpenCode Desktop 2.6.1 the gear in the window’s top bar does too), and **Waypoints** is a page in its left column. It has two switches:

- **Show the message strip**
- **Show the number on each message** turns **↑ #7 · 4:37 PM** under the replies on and off.

In the command palette (**Ctrl+K** on Linux):

- **Waypoints: show or hide the strip**
- **Waypoints: go back**
- **Waypoints: go to the strip** puts the keyboard on the strip.
- **Waypoints: diagnostics** shows which parts of the app the plugin found. Include its text in a bug report.

No command has a shortcut. Assign one in **Settings › Shortcuts**.

## What Waypoints does not do

- It never changes a session. It does not send, rewind, fork or delete anything.
- It makes no network requests of its own. It reads messages from the OpenCode server the session belongs to and nothing else.
- It shows no strip and no numbers in subagent sessions, and no strip in sessions with fewer than two messages of yours.
- It does not work in the terminal.

## Compatibility and limits

Checked on Linux with OpenCode Desktop 2.6.1 and a disposable profile, with sample sessions answered by a fake model: a helper plugin and the app's own inspection interface ran a set of checks inside the real app. They cover the strip beside the side panel and Settings, jumping to loaded and unloaded messages, jumping twice to the same message, going back, the keyboard, marks from both menus and after a restart, the **★** filter, **↑ #7** under the replies, compaction, rewinding and sending again, queued messages, a message with only an attachment, subagent sessions, two days in one session, switching sessions quickly, both switches, the four commands, all listed in the command palette and one of them picked from it, the light and dark themes, smooth scrolling in sessions of 230 and 3000 messages, installing the package from a throwaway local npm registry with its consent dialog, and loading a local folder listed in `opencode.json`, added by hand and with the installer. With the command line, `opencode plugin update` and `opencode plugin remove` were also tried against that registry. The gestures were simulated, not a person's hand. Automated tests simulate the app for everything else. The checks inside the app ran again with OpenCode Desktop 2.6.4 and 2.6.6.

Not checked: everyday use in a real profile, sessions answered by a real model, Windows, macOS, several servers, right-to-left languages, forked sessions, the install from GitHub, the app running an updated copy, and themes other than the app's own light and dark. On Windows and macOS only the automated tests run.

OpenCode Desktop's plugin interface is still experimental, and Waypoints reads the messages through the server's own API, which is not part of it. After an OpenCode update a part may stop working: that part hides, the rest keeps working, and **Waypoints: diagnostics** says which one. The plugin's interface is in English, Spanish, French, German, Italian, Portuguese (Brazil), Simplified Chinese, Japanese and Korean, and follows the language of the app.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Project activity

[Changelog](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
