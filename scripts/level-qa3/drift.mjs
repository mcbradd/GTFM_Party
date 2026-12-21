import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { observeSupply, scenario } from "../level-study/approach.mjs";
import { startBrowser } from "../level-study/instrument.mjs";

const tree = execFileSync("git", ["rev-parse", "HEAD:src"], { encoding: "utf8" }).trim();
assert.equal(tree, "d6dc3c67c32346b092ec132a77dd0fcaa4b96c50");
const profiles = [
  324879, 353844, 345932, 389519, 360716, 301712, 343221, 317686, 390622, 384199, 357617, 302522,
];
const out = resolve(process.argv[2]);
const isolate = process.argv[3] === "--isolate";
const targets = [
  [301712, 1, 2, 0],
  [301712, 1, 2, 4],
  [360716, 0, 0, 3],
  [360716, 0, 0, 4],
  [360716, 0, 1, 2],
  [360716, 0, 5, 4],
  [360716, 1, 4, 3],
];
const jobs = [];
if (isolate) {
  for (const [profile, block, turn, seat] of targets)
    jobs.push({
      profile,
      block,
      site: scenario(profile, 2),
      layout: profile % 6,
      room: Math.floor(profile / 6),
      target: [turn, seat],
    });
} else
  for (const profile of [...profiles, 280874, 134267])
    for (const block of [0, 1]) {
      const site = scenario(profile, profile === 280874 ? 4 : 2);
      jobs.push({ profile, block, site, layout: profile % 6, room: Math.floor(profile / 6) });
    }
function extra(source, id) {
  const original = observeSupply(source, id);
  if (!id.endsWith("/edition/party.ts")) return original;
  let s = original;
  function before(k, t) {
    assert.equal(s.split(k).length, 2, k);
    s = s.replace(k, `${t}\n${k}`);
  }
  before(
    "} else if (s.pad >= 0) {",
    `
 const tr=r.trace; const candidate=r.rising && ["vault","lift","fan"].includes(r.rising.tool)&&r.rested===bank&&!cpuTyping&&tr?.route.length===1&&goal===scene.flag&&!r.mode&&!r.cargo&&!r.layer&&chalkSupply(scene,s.i);
 if(candidate && p.y>=candidate.body.translation().y-40){
   const a=tr.qaMotion??={start:ticks+1,changes:0};
   if(direction!==0){a.changes++;a.first??=[ticks+1,direction,p.x,p.y];}
   const target=globalThis.study.target;if(globalThis.study.neutral&&(!target||target[0]===maker&&target[1]===s.i))direction=0;
 }`,
  );
  before(
    "if (r.typing) t.typing++;",
    `
 if(t.launch&&(!t.touch||ticks===t.touch[0])&&ticks<t.launch[0]+130){
  const bag=chalkBag();
  if(bag&&scene.objectLayer(bag)===r.layer){
    const g=r.shape.contactCollider(bag.body.collider(0),350)?.distance;
    const sample=[ticks,p.x,p.y,g];
    if(!t.qaClosest||g<t.qaClosest[3])t.qaClosest=sample;
    if(p.y<=bag.body.translation().y)t.qaLevel??=sample;
    if(t.touch){if(!r.usedPickups.has(bag)||!(g<=1))throw Error("No physical receipt");}
  }
 }`,
  );
  return s;
}
const host = await startBrowser(4552, extra);
const races = [];
try {
  let i = 0;
  await Promise.all(
    Array.from({ length: isolate ? 1 : 3 }, async () => {
      const w = await host.worker(45);
      while (i < jobs.length) {
        const job = jobs[i++];
        const rows = await w.match(job);
        const alt = await w.match({ ...job, neutral: true });
        for (const [maker, r] of rows.entries()) {
          const s = alt[maker];
          assert.equal(r.hash, s.hash);
          assert.deepEqual(r.wpm, s.wpm);
          races.push({
            ...job,
            maker,
            hash: r.hash,
            players: r.racers.map((p, seat) => {
              const short = (r, q) => ({
                time: q.finish,
                used: q.used,
                accepted: q.built,
                first: q.launch,
                route: q.route[0],
                air: q.qaMotion,
                closest: q.qaClosest,
                level: q.qaLevel,
                receipt: q.touch,
                paid: q.chalk,
                score: r.scores[seat],
              });
              return { seat, old: short(r, p), test: short(s, s.racers[seat]) };
            }),
          });
        }
      }
      await w.close();
    }),
  );
} finally {
  await host.close();
}
races.sort((a, b) => a.profile - b.profile || a.block - b.block || a.maker - b.maker);
if (isolate) {
  const seen = races.flatMap((r) =>
    r.maker === r.target[0]
      ? [{ profile: r.profile, block: r.block, maker: r.maker, ...r.players[r.target[1]] }]
      : [],
  );
  assert.equal(seen.length, targets.length);
  for (const p of seen) {
    assert.deepEqual(p.old.first, p.test.first);
    assert.deepEqual(p.old.route, p.test.route);
    assert(!p.old.receipt);
  }
  const result = { tree, seen };
  writeFileSync(resolve(out, "isolate.json"), JSON.stringify(result));
  console.log(
    seen.map((x) => [
      x.profile,
      x.block,
      x.maker,
      x.seat,
      x.old.first[0],
      x.test.receipt?.[0],
      x.test.paid,
      x.test.time,
    ]),
  );
} else {
  writeFileSync(resolve(out, "drift.json.gz"), gzipSync(JSON.stringify({ tree, races })));
  const filter = races.filter((r) => profiles.includes(r.profile)).flatMap((r) => r.players);
  const misses = filter.filter((p) => !p.old.receipt);
  const count = (a) => a.length;
  const results = {
    tree,
    profiles,
    races: filter.length / 6,
    starts: filter.length,
    originalMiss: count(misses),
    byTool: Object.fromEntries(
      ["lift", "vault", "fan"].map((t) => [t, misses.filter((p) => p.old.route?.[5] === t).length]),
    ),
    converted: misses.filter((p) => p.test.receipt).length,
    identicalDeparture: misses.filter(
      (p) => p.test.receipt && JSON.stringify(p.old.first) === JSON.stringify(p.test.first),
    ).length,
    newlyFinished: misses.filter((p) => p.test.time).length,
    lostFinish: filter.filter((p) => p.old.time && !p.test.time).length,
    lostReceipt: filter.filter((p) => p.old.receipt && !p.test.receipt).length,
    priorFinish: filter.filter((p) => p.old.time).length,
    afterFinish: filter.filter((p) => p.test.time).length,
  };
  writeFileSync(resolve(out, "drift-summary.json"), JSON.stringify(results, null, 2));
  console.log(results);
}
