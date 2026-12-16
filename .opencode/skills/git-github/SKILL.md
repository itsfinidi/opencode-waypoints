---
name: git-github
description: Use when working on OpenCode Waypoints branches, commits, GitHub issues, pull requests, CI failures, tags, changelog updates or releases, including requests to subir cambios or publicar una versión.
---

# Git and GitHub · OpenCode Waypoints

Users install through a GitHub specifier (`opencode plugin add github:itsfinidi/opencode-waypoints`), the local installer (`node scripts/install.mjs` from a ZIP or a clone) and, once published, npm. The checkout stays private (`private: true`); npm receives a separately packed, allowlisted tarball. The reviewed source, the generated `dist/gui-experimental.cjs`, the ten guides, the tag and the npm tarball must describe the same build.

| Work | Branch from `main` | Example commit |
| --- | --- | --- |
| Bug | `fix/jump-after-rewind` | `fix(host): keep the anchor when a jump is cancelled` |
| Feature | `feat/quote-by-number` | `feat(ui): quote a message by its number` |
| Documentation | `docs/install` | `docs(readme): clarify Windows paths` |
| Automation | `ci/test-matrix` | `ci: check the generated bundle` |
| Release | `release/0.1.0` | `chore(release): prepare 0.1.0` |

## From change to pull request

1. Check `git status -sb`, `git remote -v`, `git diff` and `git diff --cached`. Confirm the intended remote (a fork may differ from `itsfinidi/opencode-waypoints`). Preserve unrelated edits and the contributor's identity.
2. Use a short-lived branch. Edit `src/`, add a regression test for fixes and run `npm ci --ignore-scripts` then `npm test` on Node 24. Stage the rebuilt `dist/gui-experimental.cjs` with its source, not in a separate build commit. For a change to `src/host/` or `src/gui.tsx`, also run `node dev/check.mjs` and report its result separately.
3. Check `git diff --cached --check` and read the staged patch. Exclude real project paths, session text, tokens, logs and unrelated files. Review screenshots too: sample sessions only. After committing, rebuild and require `git diff --exit-code -- dist/gui-experimental.cjs` to pass.
4. With push authorization, open a PR against `main` using `.github/pull_request_template.md`. Link the issue if there is one. Report the OpenCode Desktop version, OS, language, checks and limitations. Use the scoped title for a squash merge. Wait for review and passing CI.

## Release example: the first release, 0.1.0

Until 0.1.0 is released the guides say "preview" and install the `main` branch. A release changes that.

- On the release branch update `package.json`, both root version fields in `package-lock.json` and `CHANGELOG.md` (replace "not released yet" with the release link). In all ten READMEs: change the `Install` heading to `Install · v0.1.0` and drop the preview sentence; pin the GitHub command and its `remove` to `github:itsfinidi/opencode-waypoints#v0.1.0`; point the ZIP link to `archive/refs/tags/v0.1.0.zip` and the clone to `git clone --branch v0.1.0`; add the Release badge and the Releases link; and, only once npm is authorized, add the `opencode plugin add opencode-waypoints` block. `tests/guides.test.mjs` checks that the ten guides share commands and links, not that the version is right, so read the README diff. Keep `private: true`. Prepare release notes from this version's changelog section.
- After merge, check out the exact `origin/main` commit that passed all three CI jobs. In a clean checkout run the install and test commands above, require a clean working tree and run `node dev/check.mjs`. Record what was actually tested and what was not.
- Verify the target SHA, remote and version with the maintainer. Pending CI or missing authorization means **stop before tagging**. Check for an existing local or remote tag; investigate any collision without moving it.
- From the verified checkout, with release authorization and reviewed notes saved outside the checkout:

```sh
git tag -a v0.1.0 HEAD -m "OpenCode Waypoints 0.1.0"
git push origin refs/tags/v0.1.0
git ls-remote origin 'refs/tags/v0.1.0^{}'
```

Compare the returned commit with `git rev-parse HEAD`. Only if identical, run `gh release create v0.1.0 --repo itsfinidi/opencode-waypoints --verify-tag --title "OpenCode Waypoints 0.1.0" --notes-file ../release-notes.md`. Check that the source ZIP includes `package.json`, `dist/gui-experimental.cjs` and `scripts/install.mjs`. In a disposable profile, test `opencode plugin add github:itsfinidi/opencode-waypoints#v0.1.0` and its removal. Verify badges and links; report the URL and SHA.

With separate npm authorization, build the archive from that checkout with `npm run pack:plugin`, inspect its file list and record its SHA-256. Confirm the version is not yet on the registry and publish only the inspected archive: `npm publish ./opencode-waypoints-0.1.0.tgz --access public --ignore-scripts`. The maintainer completes any login or 2FA themselves; never ask for codes in chat. Afterwards verify `latest`, compare the registry tarball byte for byte with the local one, and test `opencode plugin add opencode-waypoints` and removal in a disposable profile.

**Common mistakes:** An annotated tag object is not the commit it points to. Local tests do not establish remote CI success. Never `npm publish` the checkout or a tarball you did not inspect; the registry may briefly serve a cached 404 for a new version. `gh` may label the account with an old user name: check `gh api user --jq .login` before creating or pushing anything.
