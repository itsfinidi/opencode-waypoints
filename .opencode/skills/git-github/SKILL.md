---
name: git-github
description: Use when working on OpenCode Waypoints branches, commits, GitHub issues, pull requests, CI failures, tags, changelog updates or releases, including requests to subir cambios or publicar una versión.
---

# Git and GitHub · OpenCode Waypoints

Users install through npm, a GitHub tag or the local installer (`node scripts/install.mjs` from the release source ZIP or a clone). The checkout stays private (`private: true`); npm receives a separately packed, allowlisted tarball. The reviewed source, the generated `gui/init.js` and `gui/locales/*.json`, the ten guides, the tag and the npm tarball must describe the same build.

| Work | Branch from `main` | Example commit |
| --- | --- | --- |
| Bug | `fix/jump-after-rewind` | `fix(app): end a jump when the message is read` |
| Feature | `feat/quote-by-number` | `feat(view): quote a message by its number` |
| Documentation | `docs/install` | `docs(readme): clarify Windows paths` |
| Automation | `ci/test-matrix` | `ci: check the generated bundle` |
| Patch release | `release/0.1.1` | `chore(release): prepare 0.1.1` |

## From change to pull request

1. Check `git status -sb`, `git remote -v`, `git diff` and `git diff --cached`. Confirm the intended remote (a fork may differ from `itsfinidi/opencode-waypoints`). Preserve unrelated edits and the contributor's identity.
2. Use a short-lived branch. Edit `src/`, add a regression test for fixes and run `npm ci --ignore-scripts` then `npm test` on Node 24. Stage the rebuilt `gui/init.js` and `gui/locales/*.json` with their source, not in a separate build commit. For a change to `src/app/`, `src/source/` or `gui/plugin.toml`, also run `node dev/check.mjs` (headless OpenCode Desktop 2.6 in a disposable profile; Linux with gnome-shell) and report its result separately.
3. Check `git diff --cached --check` and read the staged patch. Exclude real project paths, session text, tokens, logs and unrelated files. Review screenshots too: sample sessions only. After committing, rebuild and require `git diff --exit-code -- gui/` and an empty `git status --porcelain -- gui/` to pass.
4. With push authorization, open a PR against `main` using `.github/pull_request_template.md`. Link the issue if there is one. Report the OpenCode Desktop version, OS, language, checks and limitations. Use the scoped title for a squash merge. Wait for review and passing CI.

## Release example: 0.1.0 → 0.1.1

- On the release branch update `package.json`, both root version fields in `package-lock.json`, `version` in `gui/plugin.toml` (then rebuild `gui/`) and `CHANGELOG.md` (a new `## [0.1.1](…/releases/tag/v0.1.1) — title` section on top). In all ten READMEs update every versioned item: the `Install · v0.1.1` heading, the `github:itsfinidi/opencode-waypoints#v0.1.1` pin, the source ZIP URL and the `git clone --branch v0.1.1` command. Decide whether a note about pinned entries to remove (`@<previous>`, `#v<previous>`) is needed. `tests/guides.test.mjs` requires every versioned item of the guides to name the package's version, so `npm test` fails until all ten are updated. Keep `private: true`. Prepare release notes from this version's changelog section.
- After merge, check out the exact `origin/main` commit that passed all three CI jobs. In a clean checkout run the install and test commands above, require a clean working tree and run `node dev/check.mjs`. Record what was actually tested and what was not.
- Verify the target SHA, remote and version with the maintainer. Pending CI or missing authorization means **stop before tagging**. Check for an existing local or remote tag; investigate any collision without moving it.
- From the verified checkout, with release authorization and reviewed notes saved outside the checkout:

```sh
git tag -a v0.1.1 HEAD -m "OpenCode Waypoints 0.1.1"
git push origin refs/tags/v0.1.1
git ls-remote origin 'refs/tags/v0.1.1^{}'
```

Compare the returned commit with `git rev-parse HEAD`. Only if identical, build the archive from that checkout with `npm run pack:plugin`, inspect its file list and record its SHA-256. Then run `gh release create v0.1.1 --repo itsfinidi/opencode-waypoints --verify-tag --title "OpenCode Waypoints 0.1.1" --notes-file ../release-notes.md`. Check that the source ZIP includes `package.json`, `gui/` and `scripts/install.mjs`. In a disposable profile, install `github:itsfinidi/opencode-waypoints#v0.1.1` and check that the strip appears; `node dev/check.mjs` has no `--via github` yet, so say how it was checked. Verify badges and links; report the URL and SHA.

Pushing the tag also starts `.github/workflows/publish.yml`, so it needs npm authorization too: it tests and packs the tagged commit again and sends the archive to npm's staging area with `npm stage publish`, with no npm token (npm trusts that workflow: package settings › Trusted Publisher › GitHub Actions, `itsfinidi/opencode-waypoints`, `publish.yml`, without direct `npm publish`). Nothing is public yet. Compare the SHA-256 the run prints with the one of the archive built from the verified checkout; if they differ, compare the contents and explain why before going on. The maintainer then approves the staged version on npmjs.com (**Staged Packages**) or with `npm stage approve <stage-id>`, with their own 2FA; never ask for codes in chat. A new version may answer 404 for a few minutes after it is accepted, and the `0.0.0-stage` version in the list is npm's own placeholder from the first publication.

If the workflow cannot be used, say so and, with authorization, publish the inspected archive by hand from a neutral folder such as `/tmp/opencode-waypoints-release/` (npm records the path of the published file in the public metadata): `npm publish ./opencode-waypoints-0.1.1.tgz --access public --ignore-scripts`. That version will have no provenance, which `SECURITY.md` calls suspicious: say it in the release notes.

Afterwards verify `latest` and its provenance (`npm view opencode-waypoints dist.attestations`), compare the registry tarball byte for byte with the staged one, and in a disposable profile install `opencode-waypoints` from the registry, check the consent dialog and the strip (as `node dev/check.mjs --via npm` does with a local registry), then `opencode plugin remove opencode-waypoints`.

The guides on `main` name the npm command and the tag as soon as the release branch merges, so tag, release and publish right after that merge: until then those commands fail.

**Common mistakes:** An annotated tag object is not the commit it points to. Local tests do not establish remote CI success. Never `npm publish` the checkout or a tarball you did not inspect; the registry may briefly serve a cached 404 for a new version. `gh` may label the account with an old user name: check `gh api user --jq .login` before creating or pushing anything.
