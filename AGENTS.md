# OpenCode Waypoints

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing behavior. For Git or GitHub work use the project [git-github skill](.opencode/skills/git-github/SKILL.md).
- When resuming work in the maintainer's checkout, read `notas.local/` if present: the design, what was verified in the real app and the known limits. Read it before touching `src/host/`. Treat it as private context, not authorization to publish or contact anyone.
- Design notes, plans and handoff notes are private: keep them under `notas.local/`, never in `docs/`.
- The plugin never changes a session: no prompts, reverts, forks or deletions. It reads messages and stores its own marks and two settings.
- `src/model` stays free of Solid, the DOM and OpenCode packages. `src/host` owns everything that relies on the app's internals, and `src/host/selectors.ts` owns every selector and command id.
- Nothing may throw or reject into the app. A missing hook hides its part; `diagnose` reports it.
- Never show a number before the complete list is known. Never clear the router's anchor. Never write `window.location` or `history`. Never put message text into markup or a stylesheet.
- Edit translations in `src/i18n.ts`. Keep the nine dictionaries and the ten README guides aligned. Use sample sessions only in screenshots and examples.
- Node 24: `npm ci --ignore-scripts`, then `npm test`. Commit the rebuilt `dist/gui-experimental.cjs` together with its source. Never hand-edit it.
- `node dev/check.mjs` checks the plugin inside a real OpenCode Desktop with a disposable profile. Never run the plugin's checks against a real profile.
- Report simulated tests separately from checks in the real app. Do not publish, tag or release without maintainer approval.
