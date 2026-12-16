# OpenCode Waypoints

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing behavior. For Git or GitHub work use the project [git-github skill](.opencode/skills/git-github/SKILL.md).
- The design, what was verified in the real app and the known limits are in `docs/superpowers/specs/`. Read the latest sections before touching `src/host/`.
- The plugin never changes a session: no prompts, reverts, forks or deletions. It reads messages and stores its own marks and two settings.
- `src/model` stays free of Solid, the DOM and OpenCode packages. `src/host` owns everything that relies on the app's internals, and `src/host/selectors.ts` owns every selector and command id.
- Nothing may throw or reject into the app. A missing hook hides its part; `diagnose` reports it.
- Never show a number before the complete list is known. Never clear the router's anchor. Never write `window.location` or `history`. Never put message text into markup or a stylesheet.
- Edit translations in `src/i18n.ts`. Keep the nine dictionaries and the ten README guides aligned. Use sample sessions only in screenshots and examples.
- Node 24: `npm ci --ignore-scripts`, then `npm test`. Commit the rebuilt `dist/gui-experimental.cjs` together with its source. Never hand-edit it.
- `node dev/check.mjs` checks the plugin inside a real OpenCode Desktop with a disposable profile. Never run the plugin's checks against a real profile.
- Report simulated tests separately from checks in the real app. Do not publish, tag or release without maintainer approval.
