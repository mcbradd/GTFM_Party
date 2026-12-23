import { briefs, prerequisites } from "../src/games/edition/vocabulary.ts";
import { missingObject } from "../src/games/edition/words.ts";
import { requests } from "./join.ts";
import counts from "./object-frequency.json" with { type: "json" };
import { implementationConfidence } from "./word-confidence.ts";

// Preserve module initialization order.

import { demand, eligible, ranked, slugOf } from "./object-queue.ts";
import { evidence } from "./word-evidence.ts";

// Preserve module initialization order.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { type Change, inventory, manifest, scores, site } from "./audit.ts";

const repo = "mcbradd/GTFM_Party";
const github = `https://github.com/${repo}`;
const branch = `${github}/blob/live-report`;
const build = JSON.parse(readFileSync("dist/build.json", "utf8"));
assert.equal(build.sha, process.env.RELEASE_SHA);
const catalog = inventory();
const shipped = catalog.filter((item) => item.live);

const history: Change[] = execFileSync(
  "gh",
  [
    "api",
    "--paginate",
    `repos/${repo}/commits?sha=${build.sha}&per_page=100`,
    "--jq",
    '.[] | {sha, name: (.author.login // ""), bot: (.author.type == "Bot"), parents: (.parents|length), subject: (.commit.message|split("\\n")[0]), date:.commit.committer.date[0:10]}',
  ],
  { encoding: "utf8", maxBuffer: 16000000 },
)
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));
assert.equal(history[0].sha, build.sha);
const safe = (s: string) =>
  s.replace(/[^\p{L}\p{N} .,!?()'’+-]/gu, (c) => `&#${c.codePointAt(0)};`);
for (const entry of history) {
  entry.name = entry.name
    ? `[@${safe(entry.name)}](https://github.com/${encodeURIComponent(entry.name)})`
    : `Unlinked author (${entry.sha.slice(0, 7)})`;
}
const issues: { number: number; title: string; state: string }[] = execFileSync(
  "gh",
  [
    "api",
    "--paginate",
    `repos/${repo}/issues?state=all&per_page=100`,
    "--jq",
    ".[] | select(.pull_request == null and .number != 5) | {number,title,state}",
  ],
  { encoding: "utf8" },
)
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
const closed = issues.filter((i) => i.state === "closed").length;
const roadmap = issues
  .map(
    (i) =>
      `- ${i.state === "closed" ? "Closed" : "Open"} · [#${i.number}](${github}/issues/${i.number}) ${safe(i.title)}`,
  )
  .join("\n");
const points = scores(history);
const link = (sha: string) => `[${sha.slice(0, 7)}](${github}/commit/${sha})`;
const header = `[Play GTFM_Party](${site}) · [Release report](${branch}/README.md) · [High Score](${branch}/HIGH_SCORE.md) · [Change log](${branch}/CHANGELOG.md) · [Remaining work](${branch}/TODO.md)

Verified **v${build.version}** · ${link(build.sha)} · [Release run](${github}/actions/runs/${process.env.RELEASE_ID}) · Built ${build.time}`;
mkdirSync("report", { recursive: true });
function save(file: string, body: string) {
  writeFileSync(`report/${file}`, `${body}\n`);
}
function page(file: string, title: string, body: string) {
  save(`${file}.md`, `# ${title}\n\n${header}\n\n${body}`);
}
// Keep public release notes current while preserving the original commit links.
const releaseNotes: Record<string, string> = {
  f6b79cf893541d0c025bd73771727dc9f3c9d797:
    "Audit every live Pages file and publish GTFM_Party progress and High Score",
  ae5241cc11c017cbc8bacd09175a20505f3168a6:
    "Assign and publish GTFM_Party boards and CPU tactics through issue comments",
  d4c4d75e583ace4252ef539e159f05a5cf9af50d: "Add GTFM_Party community board (#7)",
  a72357d4e183b38cf4e6e683b0361ec5a693ed54:
    "Open GTFM_Party to reserved, independently tested community boards",
  d8c737cbbe219198700afbde95940bf03bb9f265: "Add opt-in GTFM_Party sound cues",
  ac1ec66a9a83e08809669649d2c81997bd27bd68: "Draw six GTFM_Party courier mascots",
  "8c673f3cc0474989d3fecaa1515d4ce26d65459c": "Build the GTFM_Party maker editor",
  b2f92fd7209c6b3a5e8050b27e2731cfcbb8aa0b: "Test the GTFM_Party maker editor flow",
  d2211778bf73cef82100b64d9e2f8501f31ce236:
    "Build and race through GTFM_Party courses with CPU seats (#1)",
  d0b4f4c9f3aec4a126d28ee69676ca1ad17404a0:
    "Drive GTFM_Party turn clock, maker edits, runners and scoring (#1)",
  a0df631407524ce070f277983ea4599ce652e62f: "Resolve GTFM_Party movement and ordinary routes (#1)",
  "602b23e5dd7d1b91e9ac504945a7c73513fcdab5": "Cover GTFM_Party movement and safe routing",
  "938d6f4cbd989ff8aa475e9e0878893001627a38": "Implement GTFM_Party vocabulary and water reaction",
  bc23c01feadf2a2d769f816a69d0dde71c048028: "Test GTFM_Party vocabulary and reactions",
  e387d86e71d2f120fd0094bc1b38acd40c9ad09b: "Add six connected GTFM_Party boards (#1)",
  d5f0c9db962891d3572c25d25a309d9e36ceb23f: "Test GTFM_Party maps and every legal entrance (#1)",
  fb267d325f06e68197c888ef9a743ca71aabf233:
    "Lock GTFM_Party v1.3 after third cross-discipline review",
  c1fd49e92e7ef4cda4a9f9e66355ee7165bba2b4: "Draft GTFM_Party product and production v1.0 for #1",
};
const changes = history
  .filter((c) => c.parents <= 1)
  .map(
    (c) =>
      `| ${c.date} | ${link(c.sha)} | ${safe(releaseNotes[c.sha] ?? c.subject)} | ${c.name} | ${c.bot ? "—" : "+1"} |`,
  );
const table = "| UTC | Commit | Change | Author | Points |\n| --- | --- | --- | --- | ---: |\n";
page("CHANGELOG", "Change log", table + changes.join("\n"));
page(
  "HIGH_SCORE",
  "High Score",
  `Thanks to everyone who helped ship GTFM_Party. Each human-authored commit in this release’s history earns **one point** for its GitHub author, including code, tests, design, documentation and Studio deliveries. Merge commits and bots earn none. A squash counts once. Unlinked authors appear by commit until GitHub links their account. These credits are separate from race scores.

| Contributor | Points |
| --- | ---: |
${points.map(([name, n]) => `| ${name} | ${n} |`).join("\n")}

[See every point and its commit](${branch}/CHANGELOG.md)`,
);
const groups = ["board", "tactic"].map((kind) => {
  const all = catalog.filter((c) => c.kind === kind);
  return {
    title: kind === "board" ? "Courses" : "CPU tactics",
    total: all.length,
    count: all.filter((c) => c.live).length,
  };
});
const pending = catalog.length - shipped.length;
page(
  "TODO",
  `${pending} community stories left`,
  `[Reserve a story on #5](${github}/issues/5) with /join. This list includes temporary reservations. Wait for the bot to confirm your assignment. [Submission guide](${github}/blob/main/CONTRIBUTING.md)

[Track other game work](${github}/issues?q=is%3Aissue+is%3Aopen)

| Story | Type | Design goal |
| --- | --- | --- |
${catalog
  .filter((c) => !c.live)
  .map((c) => `| ${c.id} | ${c.kind} | ${c.goal} |`)
  .join("\n")}`,
);
const files = manifest("dist");
const comments = requests();
const verified = new Set(Object.keys(evidence()));
const queue = ranked(comments, verified);
const votes = demand(comments);
const candidates = new Set([
  ...Object.keys(counts).map((name) => "object-" + name.replaceAll(" ", "-")),
  ...votes.keys(),
  ...briefs.keys(),
]);
const unreviewed = [...candidates]
  .filter((key) => !eligible(key) && missingObject(slugOf(key).replaceAll("-", " ")))
  .sort((a, b) => (votes.get(b)?.size ?? 0) - (votes.get(a)?.size ?? 0));
page(
  "WORDS",
  "Typed vocabulary",
  `Use \`/join object\` on [#5](${github}/issues/5). Assignments skip current reservations. This release snapshot includes reserved work.

## Ready for a contribution

[Implementation confidence](${github}/blob/main/docs/AI-CONTRIBUTOR.md#implementation-confidence) estimates how clearly the brief specifies a correct first submission. Higher confidence comes first. Within each tier, prefer words that unlock more work.

| Word | Confidence | Reason | Newly ready nouns | All descendants | Distinct reporters | Image-label counts |
| --- | --- | --- | ---: | ---: | ---: | ---: |
${queue.map((r) => `| ${r.key} | ${r.confidence.level} | ${r.confidence.reason} | ${r.unlocks.length} | ${r.downstream.length} | ${r.votes} | ${r.images} |`).join("\n")}

## Waiting on a word

${[...briefs]
  .filter(([, b]) => prerequisites(b).some((k) => !verified.has(k)))
  .map(
    ([key, b]) =>
      `- ${key} (${implementationConfidence(key, b).level} confidence) needs ${prerequisites(b)
        .filter((k) => !verified.has(k))
        .join(", ")}`,
  )
  .join("\n")}

## Needs a functional brief or component tests

${unreviewed.map((key) => `- ${key} (${votes.get(key)?.size ?? 0} reports)`).join("\n")}`,
);
save("words.json", JSON.stringify({ sha: build.sha, words: evidence() }, null, 2));
save("manifest.json", JSON.stringify(files, null, 2));
page(
  "README",
  "GTFM_Party · Live release",
  `Release confirmed the public build revision. The [artifact manifest](${branch}/manifest.json) lists the files in that build. Gameplay and community links are untested.

## Project progress

${closed} of ${issues.length} project issues closed at verification, excluding the ongoing sign-up thread. Issue status tracks planning. The catalog below counts playable designs.

${roadmap}

## Community catalog

| Track | Published | Planned | Left |
| --- | ---: | ---: | ---: |
${groups.map((g) => `| ${g.title} | ${g.count} | ${g.total} | ${g.total - g.count} |`).join("\n")}
| **Total** | **${shipped.length}** | **${catalog.length}** | **${pending}** |

## Latest changes

${table}${changes.slice(0, 5).join("\n")}

## Object library

[Ranked vocabulary, dependencies and review backlog](${branch}/WORDS.md)

${readdirSync("objects")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5))
  .map((id) => `- [${id}](${site}?object=${id})`)
  .join("\n")}

${readdirSync("adjectives")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5))
  .map((id) => `- [${id} crate](${site}?adjective=${id})`)
  .join("\n")}

## Play the collection

${shipped.map((c) => `- [${c.id}](${site}?${c.kind}=${c.id}) · ${c.kind}`).join("\n")}`,
);
save(
  "scoreboard.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="80" viewBox="0 0 800 80">
<rect width="800" height="80" rx="12" fill="#201539"/>
<g font-family="sans-serif" font-size="23" font-weight="bold" fill="#ffe379">
<text x="22" y="33">Verified · ${build.sha.slice(0, 7)}</text>
<text x="22" y="62" font-size="19" fill="#fff">Community catalog</text>
${groups.map((g, i) => `<g transform="translate(${272 + i * 260} 0)"><text y="37" fill="#fff">${g.title} · ${g.count}/${g.total}</text><path d="M0 56h235" stroke="#584475" stroke-width="9"/><path d="M0 56h${(235 * g.count) / g.total}" stroke="${i ? "#ff95bf" : "#59ffcd"}" stroke-width="9"/></g>`).join("")}
</g></svg>`,
);
