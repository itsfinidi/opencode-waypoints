// Stage only the distribution files. The checkout itself stays private.
import { execFileSync } from "node:child_process"
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import pkg from "../package.json" with { type: "json" }

const { name, version, description, license, repository, exports } = pkg
const stage = mkdtempSync(join(tmpdir(), "waypoints-pack-"))
try {
  for (const file of ["gui", "tui", "LICENSE"]) cpSync(new URL(`../${file}`, import.meta.url), join(stage, file), { recursive: true })
  const manifest = { name, version, description, license, repository, exports }
  writeFileSync(join(stage, "package.json"), JSON.stringify(manifest, null, 2) + "\n")
  writeFileSync(join(stage, "README.md"), `# OpenCode Waypoints

${description}

Install this unofficial plugin for OpenCode Desktop 2.6.1 or later:

\`\`\`sh
opencode plugin add ${name}
\`\`\`

A strip of numbered squares appears at the right edge of the window, one for
each message you sent. Click a square to jump to its message. Right-click one to
mark it or use it again: the message goes back into the box where you type, and
nothing is sent. Under each reply, "↑ #7 · 4:37 PM" gives the number of the
message it answers and when you sent it.
OpenCode Desktop asks you to enable the plugin when it is installed, and may ask
again after an update; Waypoints requests no capability. Waypoints only reads your
session: it never sends, rewinds or deletes anything, and makes no network
requests of its own.

It works in OpenCode 2.6.6 or later in the terminal too: a grid of numbered
squares in the sidebar, \`/wp 7\` to jump to a message and \`/wp-mark 7\` to mark it.
The entry above loads it there as well, without asking: the terminal has no
consent dialog for plugins. "Waypoints: show or hide the grid" hides the grid.

On OpenCode Desktop 2.5.1, stay on Waypoints 0.2.1:
\`opencode plugin add ${name}@0.2.1\`.

[Installation, use, limits and all ten guides](https://github.com/itsfinidi/opencode-waypoints#readme)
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
