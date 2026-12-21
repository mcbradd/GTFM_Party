// #3. Test physical access on 103175 in the real six-seat study host.
// Change only the direction and jump inputs of nominated CPU seats on the bank.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { startBrowser } from "../level-study/instrument.mjs";

const out = resolve(process.argv[2] ?? "test-results/loop-02-qa");
mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const tree = git("rev-parse", "HEAD:src");
assert.equal(tree, git("rev-parse", "6515e70:src"));
assert.equal(
  git(
    "status",
    "--porcelain",
    "--",
    "src",
    "scripts/level-study/instrument.mjs",
    "package-lock.json",
    "vite.config.ts",
  ),
  "",
);
function observe(source, id) {
  function before(needle, text) {
    assert.equal(source.split(needle).length, 2, needle);
    source = source.replace(needle, `${text}\n${needle}`);
  }
  if (!id.endsWith("/edition/party.ts")) return;
  before(
    "} else if (s.pad >= 0) {",
    `
   // A fixed level and inputs. Do not divert players during a word or launch.
   const assigned=globalThis.study.mask & (1<<s.i);
   const bag=scene.props.find(prop=>prop.climbingChalk);
   if(assigned&&maker===0&&goal===scene.flag&&r.rested===bank&&r.grace&&
      !r.mode&&!r.tether&&!r.rising&&!r.chalk&&!r.typing&&bag&&
      !r.usedPickups.has(bag)&&r.layer===scene.objectLayer(bag)&&
      (r.qaWalk || Math.abs(aim-p.x)<10)){
     const b=bag.body.translation();
     if(Math.abs(b.x-p.x)<=80&&(!globalThis.study.limit||(r.qaWalk?.steps??0)<globalThis.study.limit[s.i])){
       const entry=r.qaWalk??={first:ticks,at:[p.x,p.y],aim,bag:[b.x,b.y],prior:[direction,up],steps:0};
       direction=(globalThis.study.sign??1)*Math.sign(b.x-p.x);up=false;
       entry.steps++;
     }
   }`,
  );
  before(
    "if (r.chalk) t.chalkTick ??= ticks;",
    `
    if(maker===0){
      const bag=scene.props.find(prop=>prop.climbingChalk);
      if(bag){
        const data=(scene.qaRows??=[])[i]??={};
        const b=bag.body.translation();
        const dist=r.shape.contactCollider(bag.body.collider(0),100)?.distance;
        data.bag??=[ticks,b.x,b.y,scene.objectLayer(bag),bag.creator];
        if(Number.isFinite(dist)&&(!data.near||data.near[1]>dist))data.near=[ticks,dist,p.x,p.y,r.layer];
        if(r.qaWalk)data.walk=r.qaWalk;
        if(r.usedPickups.has(bag))data.contact??=[ticks,dist,p.x,p.y,r.layer,r.chalk?.doses];
      }
    }`,
  );
  before("intervals, startedMs, room:roomSeed,", "qa:scene.qaRows,");
  return source;
}
const fixed = { profile: 103175, room: 17195, layout: 5, block: 1 };
const trim = ({ intervals, startedMs, qa, ...row }) => row;
const base = await startBrowser(4551);
let original;
try {
  original = (await (await base.worker(45)).match(fixed)).map(trim);
} finally {
  await base.close();
}
const b = await startBrowser(4552, observe);
try {
  const w = await b.worker(45);
  const results = [];
  for (const [mask, sign] of [0, 1, 2, 4, 8, 16, 32, 21, 42, 63]
    .map((m) => [m, 1])
    .concat([
      [63, 0],
      [63, -1],
    ])) {
    const limit = sign === 1 ? undefined : results[9].seats.map((s) => s.walk.steps);
    const races = await w.match({ ...fixed, mask, sign, limit });
    const r = races[0],
      expected = original[0];
    if (!mask) assert.deepEqual(races.map(trim), original);
    assert.deepEqual([r.hash, r.wpm, r.policies], [expected.hash, expected.wpm, expected.policies]);
    const prior = (row) => row.draws.filter((x) => x.tick <= 1962);
    assert.deepEqual(prior(r), prior(expected));
    const clock = r.racers.map((a) => a.finish);
    const points = clock.map(
      (t, i) =>
        (t === null ? 0 : clock.filter((u) => u === null || u > t).length) +
        (i ? 0 : t === null ? -5 : 1),
    );
    assert.deepEqual(r.scores, points);
    assert.deepEqual(r.totals, points);
    const seats = r.racers.map((seat, i) => {
      const sample = r.qa[i];
      assert.equal(seat.chalkTick, sample.contact?.[0]);
      const expectedPickup = sign === 1 && !!(mask & (1 << i));
      assert.equal(!!sample.contact, expectedPickup);
      assert.equal(seat.finish !== null, expectedPickup);
      if (sample.contact) {
        assert.equal(sample.contact[5], 6);
        assert.equal(sample.contact[4], sample.bag[3]);
      }
      if (seat.finish) assert(seat.assists >= 3);
      return {
        ...sample,
        used: seat.used,
        launch: seat.route[0],
        doses: seat.chalk,
        finish: seat.finish,
        score: r.scores[i],
      };
    });
    if (limit)
      assert.deepEqual(
        seats.map((s) => s.walk.steps),
        limit,
      );
    results.push({ mask, sign, seats });
    console.log(
      mask,
      sign,
      JSON.stringify(clock),
      JSON.stringify(seats.map((s) => s.contact?.[0])),
      JSON.stringify(seats.map((s) => s.walk?.steps)),
    );
    const placer = r.draws.find((d) => d.phrase === "climbing chalk" && d.accepted);
    writeFileSync(
      resolve(out, "103175-walk.json"),
      JSON.stringify(
        { tree, fixed, seconds: 45, layout: r.hash, placer, wpm: r.wpm, results },
        null,
        2,
      ),
    );
  }
} finally {
  await b.close();
}
