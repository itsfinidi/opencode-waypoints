// Stage only the distribution files. The checkout itself stays private.
import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import pkg from "../package.json" with { type: "json" }

const { name, version, description, license, repository, exports } = pkg
const stage = mkdtempSync(join(tmpdir(), "waypoints-pack-"))
try {
  const files = ["dist/gui-experimental.cjs", "LICENSE"]
  for (const file of files) {
    mkdirSync(dirname(join(stage, file)), { recursive: true })
    copyFileSync(new URL(`../${file}`, import.meta.url), join(stage, file))
  }
  const manifest = { name, version, description, license, repository, exports }
  writeFileSync(join(stage, "package.json"), JSON.stringify(manifest, null, 2) + "\n")
  writeFileSync(join(stage, "README.md"), `# OpenCode Waypoints

${description}

Install this unofficial plugin for OpenCode Desktop 2.5.1 or later:

\`\`\`sh
opencode plugin add ${name}
\`\`\`

A strip of numbered squares appears beside the conversation, one for each
message you sent. Click a square to jump to its message. Right-click one to
mark it. Waypoints only reads your session: it never sends, rewinds or deletes
anything, and makes no network requests of its own.

It relies on internal parts of OpenCode Desktop, so an OpenCode update can
break a part of it. It does not work in the terminal.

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
