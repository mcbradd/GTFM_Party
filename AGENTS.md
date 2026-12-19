# Working together

Claim one issue per prototype. Record the intended behavior, paths you own, shared interfaces, and a test that shows success. Give each developer or agent a separate checkout. For example, in PowerShell from the main checkout

```powershell
git fetch origin
git worktree add ../party-input -b feat/input origin/main
Set-Location ../party-input
npm ci
$env:PREVIEW_PORT = "4181"
npm run dev -- --port 5181
```

Use different port pairs for concurrent work. Keep node_modules, dist and test-results local to each tree. Use `git worktree list` to see active checkouts. Never reset another contributor's files.

| Path | Responsibility |
| --- | --- |
| src/core | Pure simulation, rules and seeded randomness. No Phaser or DOM imports. |
| src/scenes | Phaser lifecycle, camera, drawing and input adapters |
| src/ui | Browser overlays, typography and responsive layout |
| src/audio | User-initiated sound and cleanup |
| src/main.ts and index.html | Shared entry points. Coordinate edits before integration. |
| tests/unit and tests/browser | Rule tests and production browser scenarios |
| public/licenses | Attribution and redistribution terms |

For a new minigame, use src/games/<slug>/ with its own scene, rules and imported assets. Keep source art under art/<slug>/ and record authorship and redistribution terms alongside it. Only publish runtime exports. Agree on event names and payload types before editing shared code. Assign one integrator for dependency updates and workflow changes.

Run npm test, review git diff and push your topic branch. Include test results, any new asset licenses and screenshots for UI changes. A change is delivered only after main deploys and the public verification passes for the expected revision.

For the README prompt, follow [Comment delivery](CONTRIBUTING.md#comment-delivery). The reservation on issue #5 is the issue claim. Each story owns one JSON file under boards/ or tactics/. The studio runs tests, commits and publishes on the contributor's behalf.
