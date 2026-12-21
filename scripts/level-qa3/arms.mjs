// Independent browser observer for actual same-layer collider contacts and search eligibility.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { schedule, startBrowser } from "../level-study/instrument.mjs";

const [out, script = "scripts/level-study/flight.mjs", pilot, level] = process.argv.slice(2);
const { observeFlight, variants } = await import(pathToFileURL(resolve(script)));
const ui = JSON.parse(readFileSync(resolve(out, "46812/production.json")));
const sha = (data) => createHash("sha256").update(data).digest("hex");
const report = {
  tree: execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim(),
  observer: sha(readFileSync(script)),
  matches: 0,
  exact: 0,
  races: 0,
  eligible: 0,
  receipts: 0,
  maxDistance: -100,
  launches: 0,
  makers: 0,
  finish: 0,
  matched: {},
  pairs: [],
};
function independent(source, id) {
  source = observeFlight(source, id) ?? source;
  function after(needle, s) {
    assert.equal(source.split(needle).length, 2, needle);
    source = source.replace(needle, `${needle}\n${s}`);
  }
  if (id.endsWith("/edition/river.ts")) {
    after(
      "r.chalk = { item, doses: 6 };",
      `
     if(r.qaPhysical||!r.usedPickups.has(item)||objectLayer(item)!==r.layer)
       throw Error("Duplicate, absent or cross-layer receipt");
     const hit=r.shape.contactCollider(item.body.collider(0),1);
     if(!hit||hit.distance>1)throw Error("No chalk contact");
     r.qaPhysical={distance:hit.distance,layer:r.layer,creator:item.creator??null};
   `,
    );
    return source;
  }
  if (!id.endsWith("/edition/party.ts")) return source;
  after(
    "a.last=ticks+1;",
    `
     if(s.control!=="CPU"||cpuTyping||r.typing||r.chalk||!r.rising||r.tether||r.mode||r.cargo||r.layer||
       r.rested!==bank||!bag||!bag.body.isEnabled()||scene.objectLayer(bag)!==r.layer||
       r.usedPickups.has(bag)||goal!==scene.flag||!approach(s.i)) throw Error("Ineligible move");
     if(phase===1 && steer!==0)throw Error("Changed neutral ascent");
     const dxQA=at.x-p.x;
     if(phase===2&&steer&&steer!==Math.sign(dxQA))throw Error("Invalid steer");
     const q=r.qaAir??={first:ticks+1,steps:0};q.last=ticks+1;q.steps++;
    `,
  );
  after(
    "function recordTick() {",
    `
   for(const r of scene.racers)if(r.qaPhysical)r.qaPhysical.tick??=ticks;`,
  );
  after(
    "globalThis.emitRace({",
    `
   proof:scene.racers.map(r=>[r.qaAir??null,r.qaPhysical??null]),`,
  );
  return source;
}
const tasks = [];
for (const profile of level.split(",")) {
  const journal = gunzipSync(readFileSync(resolve(pilot, "levels", `${profile}.jsonl.gz`)))
    .toString()
    .trim()
    .split(/\r?\n/)
    .map(JSON.parse);
  for (const { rows, type, ...task } of journal) {
    const spec = variants(task.profile, task.recipe, task.priorRecipe)[task.arm];
    for (const [key, value] of Object.entries(spec)) assert.deepEqual(task[key], value);
    tasks.push({ task, expected: rows });
  }
}
const baseline = new Map();
function verify(task, rows) {
  const { arm, block, profile, layout, site } = task;
  const expected = structuredClone(ui.rounds[layout].layout);
  expected[0] = profile;
  if (site?.stone) expected[2].push(["fixed stone", site.stone, 285]);
  if (site?.umbrella) expected[2].push(["umbrella", site.umbrella, 293]);
  if (site?.bag) expected[2].push(["climbing chalk", site.bag, site.y ?? 305]);
  let total = Array(6).fill(0);
  assert.equal(rows.length, 6);
  for (const [maker, row] of rows.entries()) {
    assert.equal(row.profile, profile);
    assert.equal(row.maker, maker);
    assert.deepEqual(JSON.parse(decodeURIComponent(row.hash.slice(8))), expected);
    if (!baseline.has(profile)) baseline.set(profile, row.wpm);
    assert.deepEqual(row.wpm, baseline.get(profile));
    const proposed = schedule[6 * block + maker].map((v) =>
      task.mixed ? (v + (task.shift ?? 0)) % 3 : 0,
    );
    assert.deepEqual(row.approach, proposed);
    const clock = row.racers.map((s) => s.finish);
    if (clock.includes(null)) assert.equal(row.ticks, 5400);
    const score = clock.map(
      (t, i) =>
        (t === null ? 0 : clock.filter((u) => u === null || u > t).length) +
        (i !== maker ? 0 : t === null ? -5 : 1),
    );
    assert.deepEqual(row.scores, score);
    total = score.map((v, i) => v + total[i]);
    assert.deepEqual(row.totals, total);
    for (const [i, p] of row.racers.entries()) {
      const [seek, hit] = row.proof[i];
      assert.equal(p.air?.first, seek?.first);
      assert.equal(p.air?.last, seek?.last);
      assert.equal(p.air?.active, seek?.steps);
      if (p.air)
        assert(p.route[0][0] < p.air.first && p.route[0][5] === p.air.tool && !p.launch[3]);
      if (seek) report.eligible++;
      assert.equal(p.touch?.[0], hit?.tick);
      assert.equal(p.chalkTick, hit?.tick);
      if (hit) {
        report.receipts++;
        report.maxDistance = Math.max(report.maxDistance, hit.distance);
        assert.deepEqual(p.touch.slice(5), [hit.creator, 6, hit.layer]);
      }
      assert.equal(p.route.filter((r) => r[5] === "chalk").length, p.chalk);
      assert(p.chalk <= 6);
      if (p.chalk) {
        assert(hit && p.route.find((r) => r[5] === "chalk")[0] > hit.tick);
        report.launches += p.chalk;
      }
      assert.deepEqual(
        p.built,
        row.draws.filter((d) => d.seat === i && d.accepted).map((d) => d.phrase),
      );
      if (p.finish !== null) {
        assert(p.assists >= 3 && p.finish > 0 && p.finish <= row.ticks);
        report.finish++;
        if (i === maker) report.makers++;
      }
    }
    report.races++;
  }
  report.matches++;
  report.matched[arm] = (report.matched[arm] ?? 0) + rows.length;
}
const b = await startBrowser(4563, independent);
try {
  let i = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      const w = await b.worker(45);
      while (i < tasks.length) {
        const { task, expected } = tasks[i++];
        const rows = await w.match(task);
        verify(task, rows);
        const fields = (rs) => rs.map(({ proof, intervals, startedMs, ...r }) => r);
        if (expected) {
          assert.deepEqual(fields(rows), fields(expected));
          report.exact++;
        }
        report.pairs.push([task.profile, task.arm, task.block, sha(JSON.stringify(fields(rows)))]);
      }
      await w.close();
    }),
  );
  report.pairs.sort();
  writeFileSync(
    resolve(out, level ? `replay-${level}.json` : "arms.json"),
    JSON.stringify(report, null, 2),
  );
  console.log({ ...report, pairs: undefined });
} finally {
  await b.close();
}
