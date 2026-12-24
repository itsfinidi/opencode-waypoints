# Checks in the real app

These scripts run OpenCode Desktop 2.6 headless, in a disposable profile, on a private
gnome-shell that never shows on your screen. They are for checking Waypoints in the real
app; nothing here is part of the plugin.

## What it needs

- Linux with GNOME Shell (`gnome-shell --headless`), `dbus-run-session`, `gdbus`,
  `gsettings` and Python 3 with PyGObject (`python3-gi`).
- OpenCode Desktop 2.6 at `/usr/bin/opencode` and its command line interface at
  `/usr/share/opencode/opencode-cli` (set `WAYPOINTS_OPENCODE_APP` or
  `WAYPOINTS_OPENCODE_CLI` for other paths).
- Node.js 24.

## What stays apart from your own OpenCode

`createProfile()` (`profile.mjs`) makes a folder `/tmp/opencode/waypoints-real-*` and an
environment that points everything there: `HOME`, the `XDG_*` folders, `XDG_RUNTIME_DIR`
(so the app's single-instance lock is its own), `RUNE_DIRS_ROOT` (the app's own data), the
database, a free port for the background service and one for the fake model provider. The
environment is built from scratch: `PATH` has no folder of your home, and `WAYLAND_DISPLAY`,
`DISPLAY` and `DBUS_SESSION_BUS_ADDRESS` are never passed on. The app's language is English
unless `WAYPOINTS_LANG` sets another `LANG`.

`close()` stops what the profile started: the process groups it spawned, the background
service, and every other process whose environment carries the profile's `HOME` or
`XDG_RUNTIME_DIR` (the service, gvfs and `ibus-daemon` leave their group). Then it deletes
the folder.

`snapshotRealHome()` records the path, mtime, size and mode of every file and folder in the four
folders of your own OpenCode: `~/.config/opencode`, `~/.local/share/opencode`,
`~/.local/share/rune-opencode.stable` and `~/.config/ai.opencode.desktop`. It only stats them;
it never reads a file. `assertRealHomeUnchanged()` takes the snapshot again and fails on any
path that was added, removed or modified. The only exceptions are the paths in `IGNORED`
(`profile.mjs`), each listed with its reason. They are what your running OpenCode rewrites
by itself:
- its databases and its log;
- the shell output and git snapshots of your open sessions, and the temporary git index your
  server writes and removes while it takes a snapshot;
- the checkout these scripts run from, when it is one of OpenCode's session worktrees.

A change to an ignored path is still printed as `ignored: <path> (…)`. The databases are
ignored only when modified, and in `log/` only files that already existed: a new log file
fails the check. In `snapshot/` a new file is accepted only inside a `snapshot/<hash>/`
folder that was already there before the run (your server adds git objects to a project it
already snapshots); a new `snapshot/<hash>/` folder, or any other removal, fails the check.
The one removal accepted there is the server's temporary git index: a file named
`index.opencode-<time>-<pid>-<random>` directly in a `snapshot/<hash>/<hash>/` folder.

This check can fail on the safe side: when your own OpenCode writes a new file during a run
(a new log, the snapshot of a new project, `tool-output/`), or another of OpenCode's worktrees changes while a
check runs, the run reports the real profile as changed although the harness never touched
it. Look at the listed paths before deciding it is a leak.

Once `close()` has started, `exec` and `spawn` throw instead of starting anything new in the
profile. A profile whose folder cannot be set up removes the folder before the error reaches you.

`smoke` and `hold` close the profile and run this check however they end: normally, on an
error, or on SIGINT, SIGTERM or SIGHUP (exit 130, 143 or 129). A second Ctrl+C while it is
closing does not cut the cleanup short.

On its first launch in a profile the app downloads its browser engine (about 600 MB) into
the profile.

## Use

```sh
node dev/real/app.mjs smoke out.png [--plugin-dir DIR]...
```

One launch: profile, compositor, app, one screenshot, and everything closed again.

```sh
node dev/real/app.mjs hold --seed short,long,compacted,attachments,subagent
```

Keeps a profile up (compositor, background service, fake provider) with seeded sessions
and prints its folder and the session ids. Stop it with Ctrl+C or by creating
`<profile>/stop`. In another terminal:

```sh
node dev/real/app.mjs launch <profile> --plugin-dir <plugin>/gui [--env LANG=es_ES.UTF-8]
node dev/real/app.mjs exec <profile> -- python3 -I dev/real/shot.py out.png
node dev/real/app.mjs exec <profile> -- python3 -I dev/real/input.py click 700 300
node dev/real/app.mjs exec <profile> -- node dev/seed.mjs days
node dev/real/app.mjs exec <profile> -- opencode api get /api/session
```

`launch` runs the app until it gets SIGINT or SIGTERM. `exec` runs any command with the
profile's environment and display.

```sh
node dev/check.mjs [--via npm] [--keep] [--big] [--only R1,R2]
```

The whole check of Waypoints in the app (see the top of `dev/check.mjs`): one line per step,
`PASS`, `FAIL` or `SKIP`, then the totals and the steps that did not pass. A SKIP fails a
full run as a FAIL does; with `--only` it does not.

```sh
node dev/check-tui.mjs [--via npm] [--keep] [--only T1,T2]
```

The same for OpenCode's terminal (see the top of `dev/check-tui.mjs`), with the same output and
the same real-profile check at the end. No compositor: the terminal (`~/.opencode/bin/opencode`,
or `WAYPOINTS_OPENCODE_TUI`) runs in a pseudo-terminal at 160×45, attached to the profile's
background service. `dev/tui/driver.py` keeps its screen in pyte and answers the check in JSON
lines (keys, SGR mouse clicks and wheel, waits until the screen settles, text and colours of
each cell); `dev/tui/shot.py` draws a screen as a PNG with its colours (DejaVu Sans Mono).
pyte comes from a venv the check makes in `/tmp/opencode/waypoints-tui-venv` (with uv, or the
venv's pip); Pillow may come from the system. The package is copied out of the checkout into
the profile, so the terminal never sees the checkout's `node_modules`, and named in the
profile's `cli.json` (T12 also tries `opencode.json` alone).

What the terminal does that trips a check up:

- It reads `TZ` only as an IANA name; the minute-based zone of `dev/check.mjs` is ignored. The
  `yesterday` seed of `dev/check/seed.mjs` moves the first half of a session one day back
  (export, delete, import with the same ids) instead.
- `ctrl+x b` writes `session.sidebar` into the profile's `cli.json`; T9 puts it back.
- A subagent's session has no prompt: letters typed there are shortcuts. T10 types nothing there
  and goes up to the parent with Escape.
- A slash command is typed, the completion is left to settle, then Enter.
- The grid acts on the mouse button's release, as the terminal's own buttons do.

## Input and screenshots

- `shot.py OUT.png` saves the whole virtual monitor (1400×900, scale 1).
- `startCompositor(profile, { size, scale, name })` takes another monitor size in pixels and,
  with `scale: 2`, runs it at two pixels per point (`display.py`, through Mutter's
  DisplayConfig): `"2800x1800"` at scale 2 is 1400×900 points. Rects, `input.py` and the
  window stay in points; the app's snap has twice the pixels. A second compositor in the same
  profile needs its own `name`. `dev/screenshots.mjs` uses both.
- `input.py click|rclick|move|scroll|pan|hover X Y` takes points of the virtual monitor. The
  window's own coordinates are 32 points higher: gnome-shell's top bar sits above it.
  `hover X Y SECONDS OUT.png` keeps the pointer there and takes the shot before it goes.
  `scroll X Y STEPS` turns a wheel (one step is 120 points in the app); `pan X Y AMOUNT` scrolls
  like two fingers on a touchpad, by AMOUNT of Mutter's units (positive: the content moves
  down). The units are not points: measure what the window did (`dev/screenshots.mjs` does).
- `input.py key KEYSYM...` sends X keysyms (`ff54` is Down, `ff0d` Return, `61` is "a").

Things that trip it up:

- gnome-shell starts in the overview. Click the window once (`focusWindow()`) first.
- The pointer is moved relatively, from the top-left corner. Hot corners are turned off
  in the profile, or each move would open the overview.
- The first key of a new input session is dropped while its virtual keyboard comes up;
  `input.py key` waits and spends it on Shift.
- A plugin from a package asks for consent the first time ("Enable plugin …?"). One click
  on Enable did not always register; check that the plugin really started.

## Plugins and the inspect socket

- OpenCode Desktop 2.6.1 honours only the first `--plugin-dir`. A folder whose subfolders
  are plugins loads them all: `dev/check.mjs` builds `<profile>/plugins/{waypoints,check}`.
- `--inspect-socket PATH` works in the released app: a JSON-RPC 2.0 socket (one JSON line
  each way, protocol `rune-inspect`) with `tree` (every element: `key`, `role`, `rect`,
  `text`, `help`, `label`, `fill`, `borderColor`, `itemSelected`, `focused`, `disabled`,
  `opacity`, `loopPhase`), `find`, `action` (`click`, `focus`, `contextMenu`… on an element
  `key`; needs the current `revision`), `input` (`{type:"key", name:"ArrowDown"}`,
  `{type:"tap", key}`…), `window.appearance` (`{scheme:"dark"}`) and `snap` (`{path}`, a PNG
  of the window). A plugin's slot nodes are keyed `js:<plugin>:slot:<slot>:<id>`.
  `dev/check/drive.mjs` is a client.

## Plugin output

Checks read what a plugin writes, not the screen alone. A test plugin with the `process`
capability can append JSON lines to a file in the profile with
`Process.RunAsync({ program: "/bin/sh", args: ["-c", 'cat >> "$0"', file], stdin })`.

The app keeps every plugin's `Store` values in its own database,
`<profile>/rune/data/rune-opencode/opencode.sqlite`, table `state`, with `name =
'plugin.<plugin id>'` (Waypoints' marks: key `marks`; their names: `names`). The running app holds the database
locked; `dev/check/steps.mjs` reads a copy of it, with its `-wal` and `-shm` files, inside the
profile.
