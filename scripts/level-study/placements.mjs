// Discovery-only regression screen. Include every baseline match with a racer
// reaching the roof at two final credits or receiving a late placement.
// Do not select on candidate results. Record every seat of each selected match.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { startBrowser } from "./instrument.mjs";
import { observePiers } from "./piers.mjs";

const [hour, out, port = "4532"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sourceTree = git("rev-parse", "HEAD:src");
assert.equal(git("status", "--porcelain", "--", "src"), "");
const tasks = [];
const readLines = (data) =>
  data
    .toString()
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
const events = readLines(readFileSync(join(hour, "events.jsonl")));
assert.equal(events.at(-1).type, "complete");
const all = events.filter((e) => e.type === "level-complete");
const raw = (name) => readFileSync(join(hour, "levels", name + ".jsonl.gz"));
for (const e of all) {
  const file = raw(e.profile);
  assert.equal(createHash("sha256").update(file).digest("hex"), e.sha256);
  // Base matches are the first two records. No treatment is eligible.
  const blocks = gunzipSync(file)
    .toString()
    .split("\n", 2)
    .map((v) => JSON.parse(v));
  assert.deepEqual(
    blocks.map((b) => b.arm),
    ["base", "base"],
  );
  for (const { rows, ...task } of blocks) {
    const selected = [];
    for (const [maker, r] of rows.entries()) {
      for (const [seat, p] of r.racers.entries()) {
        if (!p.topTick) continue;
        // A draft is stamped on submission, immediately before movement.
        const last = r.draws.findLast(
          (d) =>
            d.seat === seat &&
            d.accepted &&
            d.submitted >= p.topTick - 1 &&
            !d.phrase.startsWith("equip "),
        );
        if (p.assists === 2 || last)
          selected.push({
            maker,
            seat,
            top: p.topTick,
            assists: p.assists,
            finish: p.finish,
            placed: last?.phrase,
            submitted: last?.submitted,
            used: last && p.used.includes(last.phrase),
          });
      }
    }
    if (selected.length) tasks.push({ task, rows, selected });
  }
}
const manifest = {
  revision: git("rev-parse", "HEAD"),
  sourceTree,
  discovery: all.length,
  tasks: tasks.map(({ task, selected }) => ({ task, selected })),
};
mkdirSync(out);
const save = (name, bytes) => writeFileSync(join(out, name), bytes, { flag: "wx" });
save("screen.json", JSON.stringify(manifest, null, 2) + "\n");
const report = {
  selected: tasks.flatMap((t) => t.selected).length,
  matches: tasks.length,
  gained: [],
  lost: [],
  held: 0,
  missed: 0,
  selectedMisses: 0,
  selectedRecovered: 0,
  placed: 0,
  usedThen: 0,
  usedNow: 0,
  missingPlaced: [],
};
const browser = await startBrowser(Number(port), observePiers);
let index = 0;
try {
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      const worker = await browser.worker(45);
      while (index < tasks.length) {
        const { task, rows, selected } = tasks[index++];
        const run = await worker.match(task);
        verify(run, task, 5400);
        for (const [maker, r] of rows.entries()) {
          const s = run[maker];
          for (const key of ["hash", "wpm", "policies", "maker"]) assert.deepEqual(s[key], r[key]);
          for (const [seat, p] of r.racers.entries()) {
            const q = s.racers[seat],
              id = [r.profile, task.block, maker, seat, p.finish, q.finish];
            if (p.finish === null && q.finish !== null) report.gained.push(id);
            else if (p.finish !== null && q.finish === null) report.lost.push(id);
            else if (p.finish !== null) report.held++;
            else report.missed++;
            const target = selected.find((t) => t.maker === maker && t.seat === seat);
            if (!target) continue;
            if (p.assists === 2) {
              report.selectedMisses++;
              if (q.finish !== null) report.selectedRecovered++;
            }
            if (target.placed) {
              report.placed++;
              if (target.used) {
                report.usedThen++;
                if (q.used.includes(target.placed)) report.usedNow++;
                else report.missingPlaced.push({ ...target, id, now: q.built, usedNow: q.used });
              }
            }
          }
        }
        save(
          task.profile + "-" + task.block + ".json.gz",
          gzipSync(JSON.stringify({ task, rows: run })),
        );
      }
      await worker.close();
    }),
  );
} finally {
  await browser.close();
}
save("result.json", JSON.stringify(report, null, 2) + "\n");
console.log({ ...report, gained: report.gained.length });
