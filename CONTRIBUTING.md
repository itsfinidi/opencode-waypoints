# Contributing

Questions belong in [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions).
For a reproducible problem or a proposal, [open an issue](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose).
Report vulnerabilities [privately](SECURITY.md). Follow the [code of conduct](CODE_OF_CONDUCT.md).

## Development

Fork the repository and create a short branch from `main`, such as
`fix/jump-after-rewind`. Keep changes focused. Agree on changes to how messages
are numbered or to what is stored in an issue before implementation.

Use Node.js 24 and run `npm ci --ignore-scripts`, then `npm test`.
Edit `src/`. `npm test` rebuilds `gui/init.js`, `gui/locales/*.json` and
`tui/index.tsx` from it first: commit them alongside the source they were built
from, never edit them by hand. `gui/plugin.toml` is written by hand. The build
bundles only local modules. In `gui/init.js`, `@opencode/plugin`, `@opencode/ui`
and `@rune/signal` come from the app; in `tui/index.tsx`,
`@opencode/plugin/tui`, `@opentui/*` and `solid-js` come from the terminal.
Use `npm run build:plugin` to rebuild without tests. A script named `build`
would trigger npm's Git dependency preparation inside OpenCode.

### Where things live

| Folder | What it holds | May depend on |
| --- | --- | --- |
| `src/model` | Numbering, marks and their names, days, the window of the strip and the stack of reading points. Pure functions | Nothing: no app, no `@opencode/*`, no `Date.now`, no `Intl` |
| `src/source` | The complete list of a session's messages, kept current, with retries | A request function, not the app |
| `src/view` | The strip and its hover texts as the app's `ui` nodes | `model`; tested with a fake `ui` |
| `src/app` | Everything that uses OpenCode Desktop 2.6's plugin API: services, slots, menus, commands, settings, stores | Everything above |
| `src/tui` | Everything that uses the terminal's plugin API (`@opencode/plugin/tui`) and OpenTUI | `model`, `source`, `src/view/texts.ts`, `src/guard.ts`, `src/dates.ts`, `src/i18n.ts`; never `src/app` |
| `src/guard.ts` | `guard` and `guardAsync`, which keep a failure from reaching the app or the terminal, and the problems **Waypoints: diagnostics** reports | `source` (its own error types) |
| `src/i18n.ts` | Every text the plugin shows, in nine languages | Nothing |

Rules the code must keep:

- The plugin never changes a session. It reads messages and stores its own marks,
  the names the user types for them and two settings. It may put text in the
  composer when the user asks; it never sends and never replaces what is written.
- Nothing may throw or reject into the app or the terminal. Every callback the
  app or the terminal calls goes through `guard` or `guardAsync`
  (`src/guard.ts`): a part that fails hides itself and **Waypoints:
  diagnostics** names it.
- No number is shown before the complete list of the session's messages is
  known, and never a doubtful one.
- Marks are never lost silently: a mark goes only when the user removes it, when
  a fresh complete list shows its message is gone, or when the server answers
  that its session does not exist.
- Only `src/app` talks to the app, and only the session's own server is
  contacted.
- Message text goes only into `ui.text` content, hover texts, the search dialog and
  the composer when the user asks to use a message again or to remind the agent of
  the marked ones, never into keys, ids or node names.
  A mark's name is the user's own text: it is stored, shown in the preview card
  and read out with its square, and never logged.

### Translations

The interface has nine dictionaries in `src/i18n.ts`, keyed by OpenCode's own
language codes (`br` is Brazilian Portuguese, `zh` is Simplified Chinese). The
ten guides (`README.md` and `README.<code>.md`) must stay aligned: same
structure, same commands, same links, and the interface labels they quote must
match the dictionary. OpenCode has no European Portuguese interface, so
`README.pt.md` quotes the Brazilian labels. The build writes one
`gui/locales/<code>.json` per dictionary. The app's own words the guides quote,
such as **Settings**, are listed in `tests/guides.test.mjs`, as
`node dev/screenshots.mjs --labels` read them in the app. `npm test` checks all
of this.

## Checks in the real app

`node dev/check.mjs` runs OpenCode Desktop 2.6 headless, with a disposable
profile, and checks the plugin in it. Nothing touches your own profile: the
profile has its own home, configuration, database and background service on a
free port, and the check compares your own OpenCode folders before and after.
It prints one line per step, `PASS`, `FAIL` or `SKIP`, then the totals.

- `dev/real/` starts the app in the profile, on a private headless gnome-shell
  that never shows on your screen. Its [README](dev/real/README.md) says what it
  needs and how the profile is kept apart.
- `dev/mock-provider.mjs` is a fake model provider on loopback, so sessions can
  be seeded without an account or network access.
- `dev/seed.mjs` creates sample sessions in a held profile.
- `dev/check/` is a second, dev-only plugin. The check drives the app through
  its own inspection socket and asks this plugin for what only a plugin can
  read (the routed session, the message being read, slot props).
- `dev/screenshots.mjs` takes the pictures of the guides from the made-up
  sessions of `dev/demo.mjs`, in each guide's language (`--only en,es` for some, `--picture remember` for one picture),
  one disposable profile per language, at display scale 2: into
  `docs/screenshots/<language>/` the window in the light and dark themes and seven
  feature pictures of one frame size, cut by `dev/crop.py` (Python 3 with Pillow).
  With `--labels` it also prints the app's own words the guides quote, in each of
  its nine languages.

It needs Linux with GNOME Shell (`gnome-shell --headless`), D-Bus and Python 3
with PyGObject, and OpenCode Desktop 2.6 at `/usr/bin/opencode`. On its first
launch in a profile the app downloads its browser engine (about 600 MB) into the
profile. A full run takes about 8 minutes; `--big` adds a session of 3000
messages (about 4 more). Gestures are simulated events.

`node dev/check.mjs --via npm` first packs this checkout, serves the archive
from a throwaway local registry and installs it with `opencode plugin add`, as a
user would; then it checks the consent dialog and that the installed copy draws
the strip. Report what was run in the real app separately from the simulated
tests, and say what was not checked.

Run `node dev/check.mjs` for any change to `src/app/`, `src/source/` or
`gui/plugin.toml`, and again after upgrading OpenCode Desktop. Report its result
in the pull request.

`node dev/check-tui.mjs` does the same for the terminal part, in OpenCode's real
terminal (2.6.6 or later, `~/.opencode/bin/opencode`), in its own disposable
profile: it runs the terminal headless in a pseudo-terminal, clicks and types
in it, reads its screen, and prints the same `PASS`, `FAIL` or `SKIP` lines.
`--via npm` installs the packed package from a throwaway local registry with
`opencode plugin add` first. It needs Python 3 with Pillow and the DejaVu fonts;
it makes a venv with pyte under `/tmp/opencode/` (with uv or pip). A full run
takes about 2 minutes. Run it for any change to `src/tui/`, `src/source/` or
`src/model/`, and again after upgrading OpenCode.

## Native packages

After testing, run `npm run pack:plugin` with Node.js 24 and npm. This builds
the plugin and packs a temporary directory, leaving the checkout private.
Inspect `opencode-waypoints-<version>.tgz`: only `package.json`, `README.md`,
`LICENSE`, the files of `gui/` and `tui/index.tsx` belong there. Creating the
archive does not publish it. Never publish the checkout. A release goes to npm
from `.github/workflows/publish.yml`: a version tag builds and packs again and
sends the archive to npm's staging area, where the maintainer compares it with
the reviewed one and approves it. The actions the workflows use are pinned to a
commit; change the commit and the version in its comment together.

Test Git and the local installer in fresh profiles. For Git, run
`opencode plugin add <specifier>` and check for a single global entry in
`opencode.json`, then `opencode plugin remove` with the same specifier and
verify removal. For the installer, run `node scripts/install.mjs` with comments
and another plugin in the config: check the preview, cancel and verify that
nothing changed; confirm and verify the backup and the preserved entries; run
it again and check that no file changes. Use a free service port, never the
default one, and stop the service afterwards.

## Manual checks

Use a separate profile with sample sessions:

1. Open a long session. Check the numbers on the strip and under the replies against the messages.
2. Jump to an old message, then use **↩**. Jump twice to the same message.
3. Mark two squares, one from its square and one from the message's menu, name one, mark a third from its reply, filter with **★**, restart the app and check the marks and the name.
4. Compact the session and check the line and the numbers. Right-click the line and choose **Remind the agent of what is marked**: the marked messages before it go into the box, after what you had written, and nothing is sent.
5. Rewind to an earlier message, redo, then rewind and send something else.
6. Send a message while the agent is busy and watch the dimmed square.
7. Open the side panel, make the window narrow and wide again, and open Settings: the strip stays in the session's header, goes to the window's edge while the window is narrow, and is never over Settings.
8. Turn both switches off and on in **Settings › Waypoints**. Turn the plugin off in **Settings › Extensions**.
9. Run **Waypoints: go to the strip** and move with the arrow keys.
10. Run **Waypoints: find a message…**, type a word and pick a message.
11. Run **Waypoints: diagnostics** and read its report.
