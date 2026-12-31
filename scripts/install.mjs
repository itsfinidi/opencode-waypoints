#!/usr/bin/env node
// Adds this folder of OpenCode Waypoints to the configuration of OpenCode Desktop.
// No dependencies and no network access. It edits only the "plugins" array of the
// global opencode.json(c), keeps comments and formatting, writes a backup next to
// the file it changes and puts the file back if the write fails.
//
// An entry in opencode.json reaches the terminal too, so cli.json is never read or written.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path"
import { randomUUID } from "node:crypto"
import { fileURLToPath } from "node:url"

class InstallError extends Error {}
const fail = message => { throw new InstallError(message) }

// Minimal JSONC reader: objects, arrays, strings, literals, comments and
// trailing commas, with source offsets so edits touch only what they must.
function tokenize(text) {
  const tokens = []
  for (let i = 0; i < text.length;) {
    const c = text[i]
    if (/\s/.test(c) || c === "﻿") { i++; continue }
    if (c === "/" && text[i + 1] === "/") {
      const end = text.indexOf("\n", i)
      i = end < 0 ? text.length : end
      continue
    }
    if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2)
      if (end < 0) fail("unterminated comment")
      i = end + 2
      continue
    }
    if (c === '"') {
      let j = i + 1
      while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1
      if (j >= text.length) fail("unterminated string")
      tokens.push({ type: "string", start: i, end: j + 1, value: JSON.parse(text.slice(i, j + 1)) })
      i = j + 1
      continue
    }
    if ("{}[],:".includes(c)) {
      tokens.push({ type: c, start: i, end: i + 1 })
      i++
      continue
    }
    const literal = /^(?:true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i, i + 64))
    if (!literal) fail(`unexpected "${c}"`)
    tokens.push({ type: "literal", start: i, end: i + literal[0].length, value: JSON.parse(literal[0]) })
    i += literal[0].length
  }
  return tokens
}

function parse(text) {
  const tokens = tokenize(text)
  let at = 0
  const next = type => {
    const token = tokens[at++]
    if (!token || (type && token.type !== type)) fail("invalid JSON")
    return token
  }
  function value() {
    const token = next()
    if (token.type === "string" || token.type === "literal") return { ...token, kind: "value" }
    if (token.type === "[") {
      const items = []
      while (tokens[at]?.type !== "]") {
        items.push(value())
        if (tokens[at]?.type === ",") at++
        else if (tokens[at]?.type !== "]") fail("invalid array")
      }
      return { kind: "array", start: token.start, end: next("]").end, items }
    }
    if (token.type === "{") {
      const entries = []
      while (tokens[at]?.type !== "}") {
        const key = next("string")
        next(":")
        entries.push({ key: key.value, keyStart: key.start, value: value() })
        if (tokens[at]?.type === ",") at++
        else if (tokens[at]?.type !== "}") fail("invalid object")
      }
      return { kind: "object", start: token.start, end: next("}").end, entries }
    }
    fail("invalid JSON")
  }
  const root = value()
  if (at !== tokens.length) fail("unexpected content after the configuration")
  return root
}

function indentAt(text, offset) {
  const line = text.lastIndexOf("\n", offset - 1) + 1
  return /^[ \t]*/.exec(text.slice(line))[0]
}
const splice = (text, start, end, insert) => text.slice(0, start) + insert + text.slice(end)

const same = (a, b) => {
  const real = path => { try { return realpathSync.native(path) } catch { return resolve(path) } }
  const key = path => {
    const p = real(path).replaceAll("\\", "/").replace(/\/+$/, "")
    return /^[a-z]:\//i.test(p) || process.platform === "win32" ? p.toLowerCase() : p
  }
  return key(a) === key(b)
}

// A plugins entry that loads some copy of OpenCode Waypoints, or null.
function waypointsEntry(entry, configDir) {
  if (typeof entry !== "string") return null
  // A named Git dependency can point to a fork. Match the repository itself,
  // not just the name before "@", and leave subdirectory packages alone.
  if (/^opencode-waypoints(?:@[^:/\\#@]+)?$/.test(entry)) return { entry }
  const git = entry.replace(/^opencode-waypoints@/, "")
  if (/^(?:github:|(?:git\+)?https:\/\/github\.com\/|git\+ssh:\/\/git@github\.com\/)itsfinidi\/opencode-waypoints(?:\.git)?(?:#(?!.*::path:).+)?$/i.test(git)) return { entry }
  let path
  try {
    if (entry.startsWith("file:")) path = fileURLToPath(entry)
    else if (isAbsolute(entry) || /^[a-z]:[\\/]/i.test(entry) || entry.startsWith(".")) path = resolve(configDir, entry)
  } catch {
    return null
  }
  if (!path) return null
  // A readable package.json decides. Fall back to the folder name only for an
  // old copy that is no longer on disk, so other plugins are never replaced.
  let manifest
  try {
    manifest = readFileSync(join(path, "package.json"), "utf8")
  } catch {
    return /^opencode-waypoints(?:[-_.@]|$)/i.test(basename(path)) ? { entry, path } : null
  }
  try {
    return JSON.parse(manifest).name === "opencode-waypoints" ? { entry, path } : null
  } catch {
    return null
  }
}

function edit(text, configDir, pluginDir) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n"
  const literal = JSON.stringify(pluginDir)
  if (!text.trim()) return { action: "create", text: `{${eol}  "plugins": [${literal}]${eol}}${eol}` }
  const root = parse(text)
  if (root.kind !== "object") fail("the configuration is not a JSON object")
  const found = root.entries.filter(entry => entry.key === "plugins")
  if (found.length > 1) fail('"plugins" appears more than once')
  if (!found.length) {
    if (!root.entries.length) return { action: "update", text: splice(text, root.start, root.end, `{${eol}  "plugins": [${literal}]${eol}}`) }
    const first = root.entries[0]
    const indent = indentAt(text, first.keyStart)
    const multiline = text.slice(root.start, first.keyStart).includes("\n")
    const insert = multiline ? `${eol}${indent}"plugins": [${literal}],` : ` "plugins": [${literal}],`
    return { action: "update", text: splice(text, root.start + 1, root.start + 1, insert) }
  }
  const array = found[0].value
  if (array.kind !== "array") fail('"plugins" is not a list')
  const copies = []
  for (const item of array.items) {
    const spec = item.kind === "object" ? item.entries.find(e => e.key === "package")?.value : item
    const copy = waypointsEntry(spec?.value, configDir)
    if (copy) copies.push({ ...copy, start: spec.start, end: spec.end })
  }
  if (copies.length > 1) fail("several OpenCode Waypoints copies are listed")
  if (copies.length === 1) {
    const { entry, path, start, end } = copies[0]
    if (path && same(path, pluginDir)) return { action: "none", text }
    return { action: "replace", previous: entry, text: splice(text, start, end, literal) }
  }
  // Insert right after "[" so comments inside an empty list survive.
  if (!array.items.length) return { action: "update", text: splice(text, array.start + 1, array.start + 1, literal) }
  const last = array.items.at(-1)
  const close = array.end - 1
  const closeLine = text.lastIndexOf("\n", close - 1) + 1
  if (closeLine > last.end && !text.slice(closeLine, close).trim()) {
    // "]" on its own line: add a line above it, so comments after the last
    // entry stay with that entry. Keep the list's trailing-comma style.
    const trailing = text.slice(last.end, closeLine).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").includes(",")
    const line = `${indentAt(text, last.start)}${literal}${trailing ? "," : ""}${eol}`
    return { action: "update", text: splice(splice(text, closeLine, closeLine, line), last.end, last.end, trailing ? "" : ",") }
  }
  return { action: "update", text: splice(text, last.end, last.end, `, ${literal}`) }
}

export function configDirectory(env = process.env) {
  return join(env.XDG_CONFIG_HOME || join(homedir(), ".config"), "opencode")
}

function checkPlugin(pluginDir) {
  try {
    if (JSON.parse(readFileSync(join(pluginDir, "package.json"), "utf8")).name === "opencode-waypoints") return
  } catch {}
  fail(`${pluginDir} is not an OpenCode Waypoints folder`)
}

// Reads the configuration and describes the change without writing.
export function planInstall(configDir, pluginDir) {
  const plugin = resolve(pluginDir)
  const entry = process.platform === "win32" ? plugin.replaceAll("\\", "/") : plugin
  const plan = { pluginDir: entry, changes: [], errors: [] }
  let file
  try {
    checkPlugin(plugin)
    const files = ["opencode.json", "opencode.jsonc"].map(name => join(configDir, name)).filter(existsSync)
    if (files.length > 1) fail("both opencode.json and opencode.jsonc exist; keep one of them first")
    file = files[0] || join(configDir, "opencode.json")
    const before = existsSync(file) ? readFileSync(file) : null
    const result = before ? edit(before.toString("utf8"), configDir, entry) :
      { action: "create", text: `{\n  "$schema": "https://opencode.ai/config.json",\n  "plugins": [${JSON.stringify(entry)}]\n}\n` }
    if (result.action !== "none") parse(result.text)
    plan.changes.push({ file, before, after: result.text, action: result.action, previous: result.previous })
  } catch (error) {
    if (!(error instanceof InstallError)) throw error
    plan.errors.push(file ? `${file}: ${error.message}` : error.message)
  }
  return plan
}

// Writes the planned change, or nothing.
export function applyInstall(plan, io = { rename: renameSync }) {
  if (plan.errors.length) fail(plan.errors.join("\n"))
  const pending = plan.changes.filter(change => change.action !== "none")
  for (const change of pending) {
    const current = existsSync(change.file) ? readFileSync(change.file) : null
    const unchanged = current === null ? change.before === null : change.before !== null && current.equals(change.before)
    if (!unchanged) fail(`${change.file} changed after the preview; run the installer again`)
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-")
  for (const change of pending) {
    if (change.before === null) mkdirSync(dirname(change.file), { recursive: true })
    const temp = `${change.file}.${randomUUID()}.tmp`
    writeFileSync(temp, change.after, { flag: "wx", mode: 0o600 })
    let backup
    try {
      if (change.before) {
        backup = `${change.file}.waypoints-backup-${stamp}`
        copyFileSync(change.file, backup)
      }
      // The new file replaces the old one in a single step: a failure leaves the old one whole.
      io.rename(temp, change.file)
      change.backup = backup
    } catch (error) {
      try { unlinkSync(temp) } catch {}
      if (backup) try { unlinkSync(backup) } catch {}
      throw error
    }
  }
  return pending
}

const labels = {
  create: "create with this plugin",
  update: "add this plugin, keep other entries",
  replace: "replace the other Waypoints entry",
  none: "already installed, no change",
}

async function main(args) {
  const { createInterface } = await import("node:readline/promises")
  const has = flag => args.includes(flag)
  const value = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined }
  if (has("--help") || has("-h")) {
    console.log(`Usage: node scripts/install.mjs [--yes] [--config-dir <dir>]

Adds this folder to the "plugins" list of OpenCode Desktop's global
opencode.json(c). It shows the change and asks before writing; --yes skips
the question. A changed file gets a .waypoints-backup-<date> copy alongside it.`)
    return 0
  }
  if (Number(process.versions.node.split(".")[0]) < 24) {
    console.error("OpenCode Waypoints' installer needs Node.js 24 or newer. Follow the manual steps in README.md instead.")
    return 1
  }
  const pluginDir = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  const temporary = realpathSync.native(tmpdir())
  if (realpathSync.native(pluginDir).startsWith(temporary + sep)) {
    console.error(`${pluginDir} is a temporary folder. Move OpenCode Waypoints to a permanent folder first.`)
    return 1
  }
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  // Closed input (Ctrl+D, a finished pipe) counts as an empty answer, which never applies changes.
  const lines = prompt[Symbol.asyncIterator]()
  const ask = async question => {
    process.stdout.write(question)
    const { value, done } = await lines.next()
    return done ? "" : value
  }
  try {
    const plan = planInstall(value("--config-dir") || configDirectory(), pluginDir)
    console.log(`\nOpenCode Waypoints: ${plan.pluginDir}`)
    for (const change of plan.changes) {
      const detail = change.previous ? ` (${change.previous})` : ""
      console.log(`  ${change.file}\n    ${labels[change.action]}${detail}`)
    }
    if (plan.errors.length) {
      console.error(`\nNothing was changed:\n  ${plan.errors.join("\n  ")}\nFix the file or follow the manual steps in README.md.`)
      return 1
    }
    if (plan.changes.every(change => change.action === "none")) {
      console.log("\nAlready installed. Nothing to change.")
      return 0
    }
    if (!has("--yes") && !/^y(es)?$|^s(í|i)?$/i.test((await ask("\nApply this change? [y/N] ")).trim())) {
      console.log("\nCancelled. Nothing was changed.")
      return 0
    }
    for (const change of applyInstall(plan)) {
      console.log(`Updated ${change.file}${change.backup ? ` (backup: ${basename(change.backup)})` : ""}`)
    }
    console.log("Done. Restart OpenCode Desktop if the strip does not appear.")
    return 0
  } catch (error) {
    console.error(`Nothing was changed: ${error.message}`)
    return 1
  } finally {
    prompt.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2))
}
