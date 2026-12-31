// Stage only the distribution files. The checkout itself stays private.
import { execFileSync } from "node:child_process"
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import pkg from "../package.json" with { type: "json" }

const { name, version, description, keywords, license, repository, exports } = pkg
// npm has no copy of the pictures: they come from this version's tag, which is pushed before publishing.
const pictures = `https://raw.githubusercontent.com/itsfinidi/opencode-waypoints/v${version}/docs/screenshots/en`
const stage = mkdtempSync(join(tmpdir(), "waypoints-pack-"))
try {
  for (const file of ["gui", "tui", "LICENSE"]) cpSync(new URL(`../${file}`, import.meta.url), join(stage, file), { recursive: true })
  // npm compares this address with the repository that publishes: it needs the whole of it.
  const source = { type: "git", url: `git+https://github.com/${repository.replace(/^github:/, "")}.git` }
  const manifest = { name, version, description, keywords, license, repository: source, exports }
  writeFileSync(join(stage, "package.json"), JSON.stringify(manifest, null, 2) + "\n")
  writeFileSync(join(stage, "README.md"), `# OpenCode Waypoints

**A numbered square for every message you sent. Click one to jump back to it.**

![A sample session in OpenCode Desktop with the strip of numbered squares in the middle of the session's header](${pictures}/hero-dark.png)

An unofficial plugin for OpenCode Desktop 2.6.1 or later. It works in OpenCode 2.6.6 or later in the terminal too.

\`\`\`sh
opencode plugin add ${name}
\`\`\`

Already have it? \`opencode plugin update ${name}\`

## In OpenCode Desktop

- **Jump and come back.** Click a square to go to its message; ↩ brings you back.
- **Preview.** Rest the pointer on a square to see your message and the start of the reply.
- **Marks.** Right-click a square to mark it or use it again. There are five colours, and **Add a name…** says what a mark is for. ★ shows only the marked ones.
- **Mark from a reply.** Right-click a reply to mark the message it answers.
- **Use again.** Your message goes back into the box where you type. Nothing is sent.
- **Remind the agent.** After a compaction, right-click its line: the messages you marked before it go back into the box where you type, with their numbers and names. Nothing is sent.
- **Find a message.** "Waypoints: find a message…" in the command palette filters your messages as you type.
- **Number and time.** Under each reply, "↑ #7 · 4:37 PM" gives the number of the message it answers and when you sent it.
- **Days and compactions.** Two dots for a new day, a short line where the context was compacted.

![The preview card of a sample message, with the name of its mark first](${pictures}/preview.png)

## In the terminal

A grid of the same numbers in the sidebar, with ‹ and › to turn its pages. Click a number or type \`/wp 7\` to jump to a message, or \`/wp\` and some words to find it; right-click it or type \`/wp-mark 7\` to mark it. Marks have no names there, and there is no preview, no **Use again** and no way to remind the agent of what is marked.

![A sample session in OpenCode's terminal, with the Waypoints grid in the sidebar](${pictures}/terminal.png)

## Good to know

- It only reads your session: it never sends, rewinds or deletes anything, and makes no network requests of its own.
- OpenCode Desktop asks you to enable the plugin when it is installed, and may ask again after an update; Waypoints requests no capability. The terminal loads it without asking: it has no consent dialog for plugins. "Waypoints: show or hide the grid" hides the grid.
- On OpenCode Desktop 2.5.1, stay on Waypoints 0.2.1: \`opencode plugin add ${name}@0.2.1\`.

[Full guide in ten languages, limits and what was checked](https://github.com/itsfinidi/opencode-waypoints#readme) · [Changelog](https://github.com/itsfinidi/opencode-waypoints/blob/main/CHANGELOG.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues)
`)
  const args = ["pack", "--ignore-scripts", "--pack-destination", process.cwd()]
  if (process.env.npm_execpath) {
    execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: stage, stdio: "inherit" })
  } else {
    execFileSync("npm", args, { cwd: stage, stdio: "inherit" })
  }
} finally {
  rmSync(stage, { recursive: true, force: true })
}
