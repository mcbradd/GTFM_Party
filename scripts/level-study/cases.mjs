// Discovery replays only. The paired steering test modifies ordinary CPU inputs at
// one grounded decision. It never edits a body, contact, inventory, claim or time.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { startBrowser } from "./instrument.mjs";
import { classify, closePiers, observePiers } from "./piers.mjs";

function controls(source, id) {
  let s = observePiers(source, id) ?? source;
  if (!id.endsWith("/edition/party.ts")) return s;
  const before = (key, code) => {
    assert.equal(s.split(key).length, 2, key);
    s = s.replace(key, code + "\n" + key);
  };
  before(
    "} else if (s.pad >= 0) {",
    `
    const probe=globalThis.study;
    if(probe.focus===s.i && probe.turn===maker &&
        r.rested<bank-140 && r.rested>scene.terrain.base+5 &&
        r.chalk && !r.rig && !r.cargo && !r.mode && !r.tether &&
        ![...r.tools.keys()].some(t=>highTools.has(t))){
      if (!r.testDecision && !r.rising && scene.launchReady(r,p)) {
        r.testDecision={tick:ticks+1,x:p.x,y:p.y,rested:r.rested,
          equipment:[...r.tools.keys()],doses:r.chalk.doses,credits:[...r.assists],launches:r.trace.route.length};
      }
      if(r.testDecision && probe.choice){
        const attempt=r.climbs?.[0];
        const abort=probe.choice==="abort";
        if(abort && r.rising && !attempt.failed && r.climbs.length===1 && ticks-attempt.tick>=3){
          up=false;down=false;direction=0;
        }else if(!r.rising && scene.launchReady(r,p)){
          // Commit to one side on this landing. On every subsequent landing
          // follow whichever support is closer, identically in both branches.
          const mid=scene.terrain.mill+218;
          const side=!attempt ? (probe.choice==="left"?-1:1) :
            (abort && r.climbs.length===1 ? -1 : Math.sign(p.x-mid)||1);
          const dx=mid+side*132-p.x;
          direction=Math.abs(dx)<9?0:Math.sign(dx);
          up=direction===0 && !s.up;
          down=false;
        }else if(!r.rising && attempt){
          // The old CPU otherwise steers right in the air after rising clears.
          // In either branch, release movement and wait for the actual landing.
          direction=0;up=down=false;
        }
      }
    }
  `,
  );
  before(
    "s.nextCargo = nextCargo;",
    `
    if(globalThis.study.turn===maker && globalThis.study.focus!==undefined) {
      const pos=racer.body.translation();
      (racer.motion??=[]).push([pos.x,pos.y,direction,vertical,move.jump,move.dropPressed,move.use,
        move.take,cpuTyping,racer.assists.size,racer.chalk?.doses??0]);
    }
  `,
  );
  before(
    "globalThis.emitRace({",
    `
    const deck=terrain.shelves.find(s=>s.kind==="viaduct");
    const edges=[];
    for(const sign of [-1,1])for(const delta of [-14.001,-14,14,14.001]){
      const x=deck.bearings[0].x+sign*132+delta;
      const p={x,y:deck.y-24};
      const hook=anchor(terrain,p,0);
      edges.push([sign,delta,x,hook,!!hook && hasGrip(terrain,p,hook)]);
    }
  `,
  );
  before("geometry:{base:terrain.base", "edges,");
  before("climbs:r.climbs??[],decision:r.testDecision,", "motion:r.motion,");
  return s;
}

const [discovery, out, port = "4532", mode = "all"] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const digest = (x) => createHash("sha256").update(x).digest("hex");
const save = (file, data) => writeFileSync(join(out, file), data, { flag: "wx" });
mkdirSync(out);
const discoveryEvents = readFileSync(join(discovery, "events.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map(JSON.parse);
const cases = [
  [187409, "cross1", 0, 1, 0],
  [41795, "cross1", 0, 1, 0],
  [165103, "base", 0, 5, 1],
  [243839, "base", 0, 1, 5],
  [80849, "base", 1, 3, 4],
  [2476, "cross1", 0, 0, 3],
  [2476, "cross2", 0, 0, 3],
  [7384, "cross1", 0, 3, 2],
  [7384, "cross2", 0, 3, 2],
  [7384, "cross1", 0, 0, 3],
  [7384, "cross2", 0, 0, 3],
  [103175, "base", 0, 0, 0],
  [103175, "base", 1, 0, 0],
  [11551, "base", 0, 0, 0],
];
const choices = [
  [7384, "cross2", 0, 3, 2],
  [7384, "cross1", 0, 3, 2],
  [7384, "cross1", 0, 0, 3],
  [7384, "cross2", 0, 0, 3],
  [7384, "cross1", 0, 3, 1],
  [7384, "cross2", 0, 0, 0],
  [11551, "base", 0, 0, 3],
  [187409, "cross1", 0, 1, 0],
  [41795, "cross1", 0, 1, 0],
  [103175, "base", 0, 0, 2],
  [165103, "base", 0, 5, 2],
  [2476, "cross1", 0, 0, 1],
  [2476, "cross1", 0, 0, 4],
  [2476, "cross2", 0, 0, 1],
  [2476, "cross2", 0, 0, 4],
  [80849, "base", 1, 3, 5],
];
if (mode === "smoke") cases.splice(1);
const tasks = [];
function taskFor([profile, arm, block, turn, focus], seconds, choice) {
  const source = readFileSync(join(discovery, "levels", profile + ".jsonl.gz"));
  const record = discoveryEvents.find((e) => e.profile === profile && e.type === "level-complete");
  assert.equal(digest(source), record.sha256);
  const m = gunzipSync(source)
    .toString()
    .trim()
    .split("\n")
    .map(JSON.parse)
    .find((m) => m.arm === arm && m.block === block);
  const { rows, ...args } = m;
  const id = [profile, arm, block, turn, focus, seconds, choice ?? "control"].join("-");
  const task = { ...args, turn, focus, choice };
  tasks.push({ task, seconds, id, old: rows });
  return id;
}
for (const c of cases) {
  taskFor(c, 45);
  if ([103175, 165103, 243839, 80849].includes(c[0])) taskFor(c, 120);
}
const pairs = [];
if (mode !== "smoke") {
  for (const c of choices) pairs.push(["left", "right"].map((choice) => taskFor(c, 45, choice)));
  taskFor(choices[1], 45, "abort");
}
const before = git("rev-parse", "HEAD:src") === "ef27223ba653bc93f2f1c4cb022e94db67e89fe9";
const manifest = {
  revision: git("rev-parse", "HEAD"),
  sourceTree: git("rev-parse", "HEAD:src"),
  tasks: tasks.map((t) => t.id),
  before,
};
assert.equal(git("status", "--porcelain", "--", "src"), "");
save("manifest.json", JSON.stringify(manifest, null, 2));
const b = await startBrowser(Number(port), controls);
const rows = {},
  summaries = {};
function beats(row, i) {
  const t = row.racers[i].finish ?? Infinity;
  return row.racers.filter((p) => t < (p.finish ?? Infinity)).length;
}
try {
  for (const seconds of [45, 120]) {
    const queue = tasks.filter((t) => t.seconds === seconds);
    await Promise.all(
      Array.from({ length: Math.min(queue.length, 8) }, async () => {
        const w = await b.worker(seconds);
        while (queue.length) {
          const { id, old, task } = queue.shift();
          const { turn, focus, choice } = task;
          const all = await w.match(task);
          verify(all, task, seconds * 120);
          const r = all[turn],
            p = r.racers[focus];
          assert.equal(r.hash, old[turn].hash);
          if (!choice && seconds === 45 && before) {
            for (const [i, row] of all.entries()) {
              assert.deepEqual(
                row.racers.map((p) => p.finish),
                old[i].racers.map((p) => p.finish),
              );
              assert.deepEqual(row.draws, old[i].draws);
            }
          }
          for (const [, delta, , , grip] of r.edges) assert.equal(grip, Math.abs(delta) <= 14);
          const raw = gzipSync(JSON.stringify({ task, seconds, all }));
          save(id + ".json.gz", raw);
          rows[id] = r;
          const first = p.climbs[0];
          summaries[id] = {
            sha256: digest(raw),
            profile: r.profile,
            maker: turn,
            seat: focus,
            hash: r.hash,
            policies: r.policies,
            wpm: r.wpm,
            assigned: r.assigned,
            decision: p.decision,
            opening: p.built[0],
            route: p.route.slice(0, 3),
            first,
            side: classify(p, focus, r.geometry),
            roof: p.roof,
            used: p.used,
            credits: p.credits,
            finishes: r.racers.map((p) => p.finish),
            beats: r.racers.map((_, i) => beats(r, i)),
            scores: r.scores,
            totals: r.totals,
            changes: all.map((t, j) => t.racers.map((x, k) => [old[j].racers[k].finish, x.finish])),
          };
        }
        await w.close();
      }),
    );
  }
} finally {
  await b.close();
}
const results = [];
for (const [left, right] of pairs) {
  const seat = summaries[left].seat;
  const a = rows[left],
    b = rows[right],
    p = a.racers[seat],
    q = b.racers[seat];
  assert.deepEqual(p.decision, q.decision);
  assert.ok(p.decision);
  const prefix = (r) => r.racers.map((t) => t.motion.slice(0, p.decision.tick - 1));
  assert.deepEqual(prefix(a), prefix(b));
  assert.deepEqual(a.draws, b.draws);
  assert.deepEqual(a.wpm, b.wpm);
  assert.deepEqual(a.geometry, b.geometry);
  assert.deepEqual(a.hash, b.hash);
  assert.deepEqual(a.policies, b.policies);
  const nearer = p.decision.x < a.geometry.mill + 218 ? "left" : "right";
  const valid =
    p.finish !== null &&
    q.finish !== null &&
    summaries[left].side === "left" &&
    summaries[right].side === "right";
  const sign = nearer === "left" ? 1 : -1;
  const ticksSaved = valid ? sign * (q.finish - p.finish) : null;
  const beatGain = valid ? sign * (beats(a, seat) - beats(b, seat)) : null;
  let fixed = true;
  for (let i = 0; i < 6; i++)
    if (i !== seat) {
      const through = Math.min(a.racers[i].motion.length, b.racers[i].motion.length);
      if (
        JSON.stringify(a.racers[i].motion.slice(0, through)) !==
        JSON.stringify(b.racers[i].motion.slice(0, through))
      )
        fixed = false;
    }
  results.push({
    left,
    right,
    nearer,
    valid,
    beatGain,
    ticksSaved,
    identicalRivals: fixed,
    prefix: digest(JSON.stringify(prefix(a))),
  });
}
const summary = { ...manifest, summaries, results };
save("results.json", JSON.stringify(summary, null, 2));
console.log(results);
for (const [id, s] of Object.entries(summaries))
  if (!id.endsWith("left") && !id.endsWith("right")) console.log(id, s.side, s.roof, s.finishes);
if (mode !== "smoke") {
  const failed = tasks.find((t) => t.task.choice === "abort"),
    row = rows[failed.id],
    p = row.racers[failed.task.focus];
  assert.equal(classify(p, failed.task.focus, row.geometry), null);
  assert.ok(p.climbs[0].failed && p.climbs[1].landed && p.climbs[1].x < row.geometry.mill + 218);
  const e = rows[pairs[0][0]],
    i = summaries[pairs[0][0]].seat;
  for (const [sign, delta, x, hook, grip] of e.edges) {
    const edge = structuredClone(e.racers[i]);
    // Mutate only a copy of the observer's record for precise boundary unit checks.
    const c = edge.climbs[0];
    Object.assign(c, { x, hook, neutral: hook, grip: true });
    assert.equal(
      classify(edge, i, e.geometry),
      grip ? (sign === -1 ? "left" : "right") : null,
      String(delta),
    );
  }
  const boundary = structuredClone(e);
  for (const r of boundary.racers) r.finish = null;
  const f = boundary.racers[i];
  f.finish = 5280;
  const j = (i + 1) % 6;
  const second = structuredClone(rows[pairs[0][1]].racers[i]);
  for (const c of second.climbs) c.seat = j;
  boundary.racers[j] = second;
  second.finish = 5400;
  assert.equal(closePiers(boundary), 1);
  f.finish = 5279;
  assert.equal(closePiers(boundary), 0);
  f.finish = 5400;
  assert.equal(closePiers(boundary), 1);
  second.finish = null;
  assert.equal(closePiers(boundary), 0);
  for (const side of ["left", "right"])
    assert.ok(results.some((x) => x.identicalRivals && x.nearer === side && x.ticksSaved > 0));
  assert.ok(results.some((x) => x.identicalRivals && x.ticksSaved > 0 && x.beatGain > 0));
}
save("checks.json", JSON.stringify({ complete: true, at: new Date().toISOString() }));
