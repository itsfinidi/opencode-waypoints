# OpenCode Waypoints

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing behavior. For Git or GitHub work use the project [git-github skill](.opencode/skills/git-github/SKILL.md).
- When resuming work in the maintainer's checkout, read `notas.local/` if present: the design, what was verified in the real app and the known limits. Read it before touching `src/app/` or `src/source/`. Treat it as private context, not authorization to publish or contact anyone.
- Design notes, plans and handoff notes are private: keep them under `notas.local/`, never in `docs/`.
- The plugin never changes a session: no prompts, reverts, forks or deletions. It reads messages and stores its own marks and two settings. It may put text in the composer when the user asks; it never sends and never replaces what is written.
- `src/model` imports nothing from the app, `@opencode/*`, `Date.now` or `Intl`. `src/source` gets a request function, not the app. `src/app` is the only layer that uses OpenCode Desktop 2.6's plugin API, and it owns every slot, menu, command, setting and store id. `src/tui` is the only layer that uses the terminal's plugin API (`@opencode/plugin/tui`) and OpenTUI; it never imports `src/app`.
- Nothing may throw or reject into the app. Every callback the app calls goes through `guard`; a part that fails hides itself and `diagnose` reports it.
- Never show a number before the complete list is known, and never a doubtful one. Never lose marks silently. Contact only the session's own server. Message text goes only into `ui.text` content, hover texts and the composer when the user asks to use a message again, never into keys, ids or node names.
- Edit translations in `src/i18n.ts`. Keep the nine dictionaries and the ten README guides aligned. Use sample sessions only in screenshots and examples.
- Node 24: `npm ci --ignore-scripts`, then `npm test`. Commit the rebuilt `gui/init.js` and `gui/locales/*.json` together with their source. Never hand-edit them; `gui/plugin.toml` is hand-written.
- `node dev/check.mjs` checks the plugin inside a real OpenCode Desktop 2.6, headless, with a disposable profile (Linux with gnome-shell). Never run the plugin's checks against a real profile, and never touch a running OpenCode you did not start.
- Report simulated tests separately from checks in the real app. Do not publish, tag or release without maintainer approval.
