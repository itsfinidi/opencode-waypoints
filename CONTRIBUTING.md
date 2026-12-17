# Contributing

Questions belong in [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions).
For a reproducible problem or a proposal, [open an issue](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose).
Report vulnerabilities [privately](SECURITY.md). Follow the [code of conduct](CODE_OF_CONDUCT.md).

## Development

Fork the repository and create a short branch from `main`, such as
`fix/jump-after-rewind`. Keep changes focused. Agree on changes to how messages
are numbered or to what is stored in an issue before implementation.

Use Node.js 24 and run `npm ci --ignore-scripts`, then `npm test`.
Edit `src/`. Commit the generated `dist/gui-experimental.cjs` alongside the
source it was built from. The build bundles only local modules; `solid-js`,
`effect` and `@opencode/*` come from the app.
Use `npm run build:plugin` to rebuild without tests. A script named `build`
would trigger npm's Git dependency preparation inside OpenCode.

### Where things live

| Folder | What it holds | May depend on |
| --- | --- | --- |
| `src/model` | Numbering, marks and the stack of reading points. Pure functions | Nothing: no Solid, DOM or OpenCode packages |
| `src/source` | The complete list of the user's messages of a session | The session's own client |
| `src/host` | Everything that relies on OpenCode Desktop's internals | The app's DOM and router |
| `src/ui` | The strip, squares, preview and mark menu | `model`, `host` types |
| `src/gui.tsx` | Registration: slot, styles, commands, settings | Everything above |

Rules the code must keep:

- The plugin never changes a session. It reads messages and stores its own marks
  and two settings.
- Nothing may throw or reject into the app. If an internal hook is missing, that
  part hides.
- No number is shown before the complete list of the user's messages is known.
- Every selector and command id of the app lives in `src/host/selectors.ts`.
- Plugin elements never carry `data-message-id` or `data-timeline-row`, and
  nothing changes the height of a timeline row.
- `window.location` and `history` are never written. The anchor is never
  cleared: the app answers that by going to the end of the session.
- Message text is written as text only. Only ids that match the strict pattern
  reach a stylesheet or a link.

### Translations

The interface has nine dictionaries in `src/i18n.ts`, keyed by OpenCode's own
language codes (`br` is Brazilian Portuguese, `zh` is Simplified Chinese). The
ten guides (`README.md` and `README.<code>.md`) must stay aligned: same
structure, same commands, same links, and the interface labels they quote must
match the dictionary. OpenCode has no European Portuguese interface, so
`README.pt.md` quotes the Brazilian labels. `npm test` checks all of this.

## Checks in the real app

`node dev/check.mjs` opens OpenCode Desktop with a disposable profile and
checks the plugin in it. Nothing touches your own profile: the profile has its
own home, configuration, database and background service on a free port.

- `dev/profile.sh` creates and removes the profile.
- `dev/mock-provider.mjs` is a fake model provider on loopback, so sessions can
  be seeded without an account or network access.
- `dev/seed.mjs` creates the sample sessions.
- `dev/screenshots.mjs` takes the pictures of the guides from a made-up session
  (`dev/demo.mjs`), once in English and once in Spanish.
- `dev/check/` is a second, dev-only plugin. The packaged app refuses a remote
  debugging port on purpose, so the checks run from inside the window: this
  plugin acts on what Waypoints draws and writes the result to the profile.

It needs Linux and OpenCode Desktop at `/opt/OpenCode/ai.opencode` (set
`WAYPOINTS_DESKTOP` for another path). The test window must stay visible on an
unlocked screen: a window the system is not drawing gets no animation frames
and the app does not scroll in it, so the check stops with `NOT_DRAWN` instead
of reporting failures. Gestures are simulated events.

`node dev/check.mjs --via installer`, `--via github:itsfinidi/opencode-waypoints#v<version>`
and `--via opencode-waypoints --tarball <archive>` first put Waypoints into the
profile the way a user would (the local installer, a Git specifier, or npm from
a throwaway local registry that serves the packed archive) and then run the
same checks on that copy. Report
what was run in the real app separately from the simulated tests, and say what
was not checked.

`node dev/check.mjs --days` checks the day lines instead, in one session seeded
across a whole UTC hour: it waits for that hour (up to 60 minutes) and opens the
app in the time zone where that hour is midnight, so the screen must stay
unlocked from the hour on.

Run `node dev/check.mjs` for any change to `src/host/` or `src/gui.tsx`, and
again after upgrading OpenCode Desktop. Report its result in the pull request.

## Native packages

After testing, run `npm run pack:plugin` with Node.js 24 and npm. This builds
the plugin and packs a temporary directory, leaving the checkout private.
Inspect `opencode-waypoints-<version>.tgz`: only `package.json`, `README.md`,
`LICENSE` and `dist/gui-experimental.cjs` belong there. Creating the archive
does not publish it. Only the reviewed archive from the tagged commit is
eligible for a separately authorized npm release. Never publish the checkout.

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

1. Open a long session. Check the numbers on the strip against the messages.
2. Jump to an old message, then use **↩**. Jump twice to the same message.
3. Mark two squares, filter with **★**, reload the window and check the marks.
4. Compact the session and check the line and the numbers.
5. Rewind to an earlier message, redo, then rewind and send something else.
6. Send a message while the agent is busy and watch the dashed square.
7. Open the side panel, narrow the window below 768 px, widen it again.
8. Turn both settings off and on. Turn the plugin off in **Settings → Extensions**.
9. Repeat the jump with **New timeline** on in **Settings → Experimental**.
10. Run **Waypoints: diagnostics** and read its report.
