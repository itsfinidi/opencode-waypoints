## What changed and why?

Related issue (if any):

## Verification

List commands, results, skipped checks and any remaining risks. For UI changes,
include the OpenCode Desktop version, OS, language and a screenshot with a sample session.

- [ ] I ran `npm test` and included the rebuilt `dist/gui-experimental.cjs` if it changed.
- [ ] I ran `node dev/check.mjs` if the change touches `src/host/` or `src/gui.tsx`, or I say why not.
- [ ] I checked that the plugin still never changes a session.
- [ ] I updated affected translations and all ten guides.
- [ ] I checked the patch and screenshots for private data and unrelated changes.
