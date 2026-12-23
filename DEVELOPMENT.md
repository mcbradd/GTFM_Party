# GTFM_Party developer guide

Start with [current work](HANDOFF.md), the [US$30 Double-A target](docs/studio/spec.md), [story tests](docs/studio/schedule.md) and [shared examples](docs/studio/contracts.md). The community catalogs below support the active stories. Check the current release scope before choosing one.

[Open issues](https://github.com/mcbradd/GTFM_Party/issues) · [Toolchain](docs/toolkit.md) · [Course files](boards) · [CPU tactics](tactics) · [Story catalog](scripts/stories.ts) · [Studio runs](https://github.com/mcbradd/GTFM_Party/actions/workflows/studio.yml)

[Current game spec](docs/production2/product.md) · [Track development](https://github.com/mcbradd/GTFM_Party/issues/3) · [Interface contract](docs/contract.md) · [Review decisions](docs/moderation.md) · [All review records](docs/reviews) · [Entity research](docs/words.md) · [Party design research](docs/feel.md)

## Run locally

Want your own copy to experiment with? Install [Node.js 24](https://nodejs.org/en/download) and [Git](https://git-scm.com/downloads). Open Terminal on macOS or Linux, or PowerShell on Windows. Paste these lines one at a time and wait for each to finish.

```sh
git clone https://github.com/mcbradd/GTFM_Party.git
cd GTFM_Party
npm ci
npm run dev
```

Open the **Local** address printed in the terminal, including `/GTFM_Party/`. Leave the terminal open while you play. Press **Ctrl+C** to stop. Next time, open the same folder and run `npm run dev`.

### Iterate before Alpha

Follow the [playable cuts](docs/production2/production.md). Use the dev server while changing the game. If something breaks, reproduce it and run only the smallest diagnostic that helps. For example, use `node --test tests/unit/contributions.test.ts` for a steward regression. The full suite is dormant. See [debugging](docs/production2/verification.md).

## Ship a prototype

Maintainers can push a reviewed topic commit directly to main by fast-forward. [Release](.github/workflows/pages.yml) installs locked dependencies, builds once and deploys that output. Only deployment gets Pages write access. The last step confirms the SHA at [build.json](https://mcbradd.github.io/GTFM_Party/build.json). Share [the live game](https://mcbradd.github.io/GTFM_Party/) and what to try. If needed, revert the offending change and confirm the replacement revision.

A ready PR gets a build only. A new PR revision cancels its older build. Main finishes an active deployment and keeps only the latest pending update. No PR event republishes an unchanged main. Version labels include the run number, attempt, short SHA and local build time. Only commit assets cleared for public distribution. See [licenses](public/licenses).

### How contributions move through review

Follow [comment delivery](CONTRIBUTING.md#comment-delivery) for community designs. Trusted scripts check reservations and data before accepting a file. The [steward](.github/workflows/contributions.yml) handles eligible PRs, retries and credit separately. Owner PRs limited to source, docs, README or changelog can merge after a successful build. Other code requires owner approval or a maintainer merge.

After publication the steward updates the [community report](https://github.com/mcbradd/GTFM_Party/tree/live-report). It may lag behind Pages. The [drift audit](.github/workflows/audit.yml) is manual for suspected file mismatches. Wait for the report to show the matching SHA before running it.
