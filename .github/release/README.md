# Publishing Chibinauts

[Workflow](../workflows/pages.yml) · [Hosted runs](https://github.com/mcbradd/Chibinauts/actions/workflows/pages.yml) · [Public build](https://mcbradd.github.io/Chibinauts/build.json)

## How updates arrive

A push to Chibinauts main or a manual run checks [GTFM_Party main](https://github.com/mcbradd/GTFM_Party/tree/main) by default. Scheduled checks run at minutes 07, 22, 37 and 52 each hour UTC. GitHub can delay these checks. [GitHub disables public schedules after 60 days without repository activity](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Re-enable the workflow in Actions and select **Run workflow** on main to catch up. An unchanged schedule skips the build if the public revision matches both repositories.

[The upstream pin](upstream) records the last incorporated upstream commit. [The sync script](sync.mjs) applies the binary-capable Git diff from the pin to the new public head with three-way conflict detection. It refuses a rewritten upstream history or a dirty checkout. Upstream code, including shared scoring, river simulation, words, dependencies and build tools, can advance. Chibinauts only runs the shared modules that its entry point imports. Upstream-only screens stay in the source tree.

The following paths are owned here and excluded from the upstream diff.

- `src/chibinauts/`, `tests/chibinauts/`, `public/chibinauts/`
- `index.html`, `vite.config.ts`, `README.md`, `AGENTS.md`
- `.github/`, `.gitattributes`, `.gitmodules`, `.gitignore`, `.npmrc`

The read-only candidate job runs the sync regression fixture, object checks, TypeScript, production build and Chromium smoke tests. A fresh writer reconstructs the tested commit, checks the exact hash and fast-forwards only Chibinauts main. It runs no candidate dependencies. The same workflow deploys the tested artifact through a separate Pages job. The action run may identify the pre-sync trigger commit. Public `build.json` must show the promoted product commit in `sha` and the incorporated upstream revision in `upstream`. Each deployment has a run-specific version and UTC build time.

No token shared across repositories is required. Read access to GTFM_Party main is public. No original editor, review or board automation runs in this repository.

## Local worktree

The linked Windows checkout uses `chibinauts/main` in `C:\Projects\Chibinauts`. Its inherited `origin` points to the original game. Use the explicit product URL below. To update a clean worktree run the helper before work. It only fast-forwards and leaves uncommitted files alone. Nothing runs persistently on the machine.

```powershell
Set-Location C:\Projects\Chibinauts
./.github/release/update-local.ps1
npm ci
npm run dev
```

Work in a separate checkout for concurrent development. After integrating and checking commits in the product worktree, publish with the explicit destination.

```powershell
git push https://github.com/mcbradd/Chibinauts.git HEAD:refs/heads/main
```

A successful run may add a sync commit. Run the local helper again to pick it up. Compare `git rev-parse HEAD`, `Get-Content .github/release/upstream` and `Invoke-RestMethod https://mcbradd.github.io/Chibinauts/build.json`. The optional command `node .github/release/rooms.mjs` tests live PeerJS signaling with isolated Chromium clients, six simultaneous seats, spectator delivery, seat rejection and rejoin.

## Recovery

- If the candidate fails to merge or build, the existing Pages deployment remains. Inspect the run. Address incompatible interfaces in product code. If a shared file needs a manual merge, reproduce the sync on a disposable branch from product main, fetch the upstream tip, apply `node .github/release/sync.mjs <full-upstream-sha>`, resolve conflicts, record the reviewed upstream SHA in the pin, test, commit and integrate the reviewed result.
- A concurrent change to either main can stop promotion. The next check starts from the new heads. A deployment failure after promotion leaves a mismatch. A scheduled check retries publication, or run the workflow manually.
- To hold an incompatible upstream revision, set the repository Actions variable `PAUSE_SYNC` to `true`. The product can still publish. For a bad deployed sync, fast-forward a clean product checkout, run `git revert <bad-sync-commit>` to restore the previous code and pin, then push as above. For a product regression, revert the relevant product change. Confirm the new public revision, fix the regression and remove the pause before running sync again.
- For a single build of the current product without pulling upstream, clear the sync checkbox on a manual run. This does not pause scheduled checks.

## Compatibility and verification

The product commit identifies an online room. A separate rules ID hashes the simulation source tree rooted in the journey, Rapier version, objects and adjectives. Changing unrelated artwork or deployment settings keeps Studio scenes compatible. An incompatible slot can still be exported as JSON. After a production build, run the browser checks with these commands.

```powershell
node .github/release/smoke.mjs
node .github/release/studio.mjs
```

Set `LIVE_URL` to the public site including the trailing slash for public checks. The separate `node .github/release/online.mjs` command uses real PeerJS connections in seven isolated Chromium clients to compare one set of results. Set `ROUNDS` to `6` for a full rotation. Browser clients cannot establish human usability across separate physical devices.
