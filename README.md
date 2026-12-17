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
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.5.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.2.1 and earlier versions do not work in OpenCode Desktop 2.6.** That version of the app no longer loads plugins built the way Waypoints is, so the strip does not appear. They still work in OpenCode Desktop 2.5.1. A version for 2.6 is being written.

Long session, and the thing you asked an hour ago is somewhere far above? This unofficial plugin for OpenCode Desktop puts a strip of numbered squares beside the conversation, one for each message you sent. Click a square and the conversation jumps to that message. The same number sits next to the message itself, so "the 7" means the same thing in both places. Waypoints only reads your session: it never sends, rewinds or deletes anything.

![A session with the strip of numbered squares on the left, cut with an ellipsis, two squares marked, and the preview of a message](docs/screenshots/en.png)

*Sample session. The highlighted square is the message being read; the coloured squares are marks.*

## Install · v0.2.1

### Desktop

Choose **one** command. One global entry in `opencode.json(c)` adds the plugin to every window. If you are switching from a local copy, remove its path from `opencode.json(c)` first.

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (pinned to this release)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

To uninstall, replace `add` with `remove` in the command you used. The npm entry stays on the version it installed until you update it:

```sh
opencode plugin update opencode-waypoints
```

To move a GitHub entry to a newer release, remove it and add the new tag.

### Local alternative

1. Extract the [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) to a permanent folder or clone the repository. The built plugin is included; no npm install is needed.

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. Restart OpenCode Desktop if the strip does not appear. To upgrade, replace the old path instead of loading two copies. The plugin ID is `opencode-waypoints`.

## Use

### The strip

Open a session where you sent at least two messages. The strip appears on the left of the conversation, centred, oldest message at the top. The square of the message you are reading is highlighted. A long session is cut like the page numbers of a table: the strip shows the first message, the last one and those around the one you are reading, with **…** in place of the rest. Click a **…**, or turn the wheel over the strip, to see the messages it hides; the strip follows your reading again when you scroll the conversation. A **…** shows what it hides: its dots take the colours of the marks, a solid line means a compaction and a dotted one a new day. Rest the pointer on it to see how many marked messages and compactions are inside and, in a session of several days, the dates it covers.

- **Jump:** Click a square. The message goes to the top of the conversation, even when it is far back in history that was not loaded yet. Click the square again, or press **Esc**, to cancel a jump that is still looking for the message. Turning the wheel cancels it too.
- **Go back:** After a jump, a **↩** square appears at the top of the strip. It returns you to the place where you were reading, at the same height. It remembers the last 20 jumps of each session until you close the window.
- **Preview:** Rest the pointer on a square to see the message number, its time, your text and, when that part of the session is loaded, the start of the reply.
- **Keyboard:** The strip is one stop in the tab order. Use the arrow keys, **Home** and **End** to move between squares and **Enter** to jump.

### Numbers

The number is the position of the message among yours in that session, starting at 1. It does not change when older history loads or when the context is compacted. If you rewind and send something else, the rewound messages are deleted and their numbers are used again.

Messages with only attachments and messages that came from a `/` command count. Shell commands (`!`), messages still waiting in the queue and anything the app wrote itself do not. A queued message shows as a dashed square without a number until it is delivered.

### Marks

Right-click a square, or focus it and press the context-menu key or **Shift+F10**, and choose one of five colours. The square and the number on the message take that colour. Choose **Remove mark** in the same menu to clear it. When a session has marks, a **★** square at the bottom of the strip shows only the marked messages; click it again to see all of them.

Marks are kept for each session and follow the message, not its number. They are stored with OpenCode Desktop's own settings on this computer and are not copied to a forked session.

### Compaction

A short line between two squares shows where the context was compacted. Rest the pointer on it to see whether it was automatic or manual, and when. Compaction never changes a number.

### Days

A dotted line between two squares shows where a new day starts, by this computer's clock. Rest the pointer on it to see the date. A session that fits in one day has none.

## Settings and commands

In **Settings → Preferences**, under **Waypoints**:

- **Show the message strip**
- **Show the number on each message**

In the command palette:

- **Waypoints: show or hide the strip**
- **Waypoints: go back**
- **Waypoints: diagnostics** shows which parts of the app the plugin found. Include its text in a bug report.

No command has a shortcut. Assign one in **Settings → Shortcuts**.

## What Waypoints does not do

- It never changes a session. It does not send, rewind, fork or delete anything.
- It makes no network requests of its own. It reads messages from the OpenCode server the session belongs to and nothing else.
- It shows no strip in subagent sessions, in windows narrower than 768 px or in sessions with fewer than two messages of yours.
- It does not work in the terminal.

## Compatibility and limits

Checked on Linux with OpenCode Desktop 2.5.1 and a disposable profile: a helper plugin ran a set of checks inside the real app, with sample sessions answered by a fake model. They cover jumping to loaded and unloaded messages, jumping twice to the same message, going back, marks surviving a reload, compaction, rewinding and sending again, queued messages, subagent sessions, the side panel, a narrow window, both settings, the **New timeline** experiment and turning the plugin off. The gestures were simulated events, not a person's hand. Automated tests simulate the app for everything else.

Not checked: the day lines and what a **…** shows (which only the automated tests cover), everyday use in a real profile, sessions answered by a real model, Windows, macOS, light themes, right-to-left languages, remote servers, forked sessions and any OpenCode version other than 2.5.1. On Windows and macOS only the automated tests run.

OpenCode has no public way to scroll to a message or to draw beside the conversation. Waypoints relies on the app's internal structure for the strip, the numbers and the jump. After an OpenCode update a part may stop working: that part hides, the rest keeps working, and **Waypoints: diagnostics** says which one. The plugin's interface is in English, Spanish, French, German, Italian, Portuguese (Brazil), Simplified Chinese, Japanese and Korean, and follows the language of the app.

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## Project activity

[Changelog](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
