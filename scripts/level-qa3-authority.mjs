// #3. Only the historical comparison below replaces a direction request.
// Mixed runs use real scheduled controls and the normal host and guest worlds.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { prepare } from "./level-qa/drive.mjs";
import { server } from "./level-qa/host.mjs";
import { reader } from "./level-qa/read.mjs";
import { issue } from "./level-qa2/control-host.mjs";
import tape from "./level-qa2/player-openings.json" with { type: "json" };
import { observeSupply } from "./level-study/approach.mjs";
import { startBrowser } from "./level-study/instrument.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const revision = git("rev-parse", "HEAD"),
  tree = git("rev-parse", "HEAD:src");
assert.equal(
  git(
    "status",
    "--porcelain",
    "--",
    "src",
    "scripts/level-study",
    "scripts/level-qa",
    "scripts/level-qa2",
  ),
  "",
);
const out = process.argv[2] ?? `test-results/first-rise-${revision.slice(0, 7)}`;
mkdirSync(out, { recursive: true });
function save(name, data) {
  writeFileSync(`${out}/${name}.json.gz`, gzipSync(JSON.stringify({ revision, tree, ...data })));
}
function patch(src, key, value) {
  assert.equal(src.split(key).length, 2, key);
  return src.replace(key, () => value);
}

function observer(src, id) {
  if (id.endsWith("/edition/river.ts")) {
    const mark = "const m = inputs[i];\n      if (m.cpuTyping) {";
    return patch(
      src,
      mark,
      mark.replace("if (m.cpuTyping)", "r.received=m.direction; if (m.cpuTyping)"),
    );
  }
  if (!id.endsWith("/edition/party.ts")) return;
  const open = "const hash=cpuCourse(qa.test.profile%6,rematches,scene.terrain.seed).hash;";
  src = patch(src, open, open.replace("=cpuCourse", "=maker===0?qa.test.link:cpuCourse"));
  const before = "s.nextCargo = nextCargo;";
  src = patch(
    src,
    before,
    `
 racer.edge=[move.jump,move.down,move.direction,ascentDirection(racer)??null];${before}`,
  );
  const end = "[...route.attempts].map(([v,n])=>[v.name,v.creator,n])];";
  return patch(
    src,
    end,
    end.slice(0, -2) +
      `,(()=>{
  const a=r.firstAscent,bag=a?.target??r.chalk?.item??chalkSupply(scene,i);
  const at=bag?.body.translation(), gap=bag&&r.shape.contactCollider(bag.body.collider(0),1)?.distance;
  return {
   commit:a?[a.tick,a.item.name,a.tool,a.first,a.direction,a.neutral,a.end,a.stop,a.advice,
      a.steerAt,a.steerUntil,a.target?pieceId(i,a.target):null]:null,
   input:r.edge??null,applied:r.received,
   bag:bag?[at.x,at.y,bag.creator??null,r.usedPickups.has(bag),gap]:null
  };
 })()];`,
  );
}
function task(kind) {
  const profile = 192467,
    reference = structuredClone([tape[profile]]);
  const [h, g] = reference[0];
  const trim = (seq, last, extra) =>
    Object.assign(Object.fromEntries(Object.entries(seq).filter(([t]) => +t <= last)), extra);
  const shot = kind === "loose" || kind === "fixed";
  const extra = shot ? [[`${kind} giant board`, 3150, Math.fround(306.8)]] : [];
  h.words = trim(h.words, 264, {
    720: shot ? "grappling gun" : kind === "late" ? "equip ball" : "equip steps",
  });
  g.words = trim(g.words, 648, {});
  h.moves = trim(h.moves, 1599, { 1675: 0, 1723: 12, 1728: 0, 1745: 4, 1746: 0 });
  g.moves = trim(
    g.moves,
    1552,
    kind === "late" ? { 1615: 0, 1702: 4, 1705: 0 } : { 1615: 0, 1745: 4, 1746: 0 },
  );
  if (shot) {
    Object.assign(h.moves, { 1790: 2, 1815: 0, 1825: 4, 1826: 0, 2050: 4, 2051: 0 });
    h.words[2030] = "equip spring";
  }
  if (kind === "late") g.words[1760] = "climbing chalk";
  if (kind === "same") h.words[1745] = "climbing chalk";
  const link = issue({
    profile,
    bag: kind === "raised" ? [3116, 78] : undefined,
    objective: [[728, 268], [["fixed tiny crate", 242, 300.75], ...extra], false],
  });
  return { profile, link, reference, block: 0, maker: 0, seconds: 45, humans: [0, 1] };
}
function compare(kind, result) {
  const { finish, totals, preOverride, compared, trace } = result;
  assert.deepEqual(preOverride, finish);
  assert.equal(compared, trace.length);
  assert.deepEqual(
    totals,
    finish.map(
      (t, i) =>
        (t === null ? 0 : finish.filter((x) => x === null || x > t).length) +
        (i ? 0 : t === null ? -5 : 1),
    ),
  );
  const data = (t, i = 0) => trace[t][i][27];
  const final = trace.at(-1).map((s) => s[27].commit);
  assert.equal(data(1724).input[0], true);
  assert.equal(data(1724).commit, null);
  if (kind === "loose" || kind === "fixed") {
    const miss = kind === "loose";
    assert.deepEqual(final[0].slice(0, 8), [
      1826,
      "grappling gun",
      "line",
      null,
      null,
      null,
      miss ? "miss" : "closed",
      1826,
    ]);
    assert.equal(trace[1826][0][10], null);
    assert.equal(trace[1826][0][7].includes("grappling gun"), !miss);
    assert.equal(trace[2051][0][10], "equip spring");
  }
  if (kind === "same")
    for (const i of [0, 1]) {
      assert.equal(data(1745, i).bag, null);
      const { commit, bag } = data(1746, i);
      assert.equal(commit[0], 1746);
      assert.equal(commit[3], 1746);
      assert.deepEqual(commit.slice(6, 8), ["contact", 1746]);
      assert.equal(trace[1746][i][5], 6);
      assert(bag[3] && Number.isFinite(bag[4]) && bag[4] <= 1);
    }
  if (kind === "late") {
    assert.equal(data(1760).bag, null);
    assert.deepEqual(final[0].slice(0, 8), [
      1746,
      "equip ball",
      "bounce",
      1761,
      0,
      1761,
      "contact",
      1790,
    ]);
    assert.equal(data(1761).bag[2], 1);
    assert.equal(trace[1761][1][5], 6);
    assert.equal(trace[1790][0][5], 6);
  }
  for (const [i, entry] of final.entries()) {
    const signs = new Set();
    let neutral = false,
      doses = 0;
    for (const row of trace) {
      const s = row[i],
        l = s[27];
      if (l.input && s[8] === null) assert.equal(l.input[2], l.applied);
      if (s[5] > doses) {
        assert.equal(s[5], 6);
        assert(l.bag[3] && Number.isFinite(l.bag[4]) && l.bag[4] <= 1);
      } else if (s[5] < doses) {
        assert.equal(s[5], doses - 1);
        assert.equal(s[10], "climbing chalk");
      }
      doses = s[5];
      if (!entry || i < 2 || l.input?.[3] == null) continue;
      const turn = l.input[3];
      if (!turn) neutral = true;
      else {
        assert(!neutral);
        signs.add(Math.sign(turn));
      }
      if (!(s[13] & 256)) assert.equal(l.applied, turn);
    }
    assert(signs.size <= 1);
    if (kind === "raised" && i >= 4) {
      assert.deepEqual([...signs], [1]);
      assert(neutral && entry[6] === "contact" && entry[5] < entry[7] && finish[i] > entry[7]);
      assert.equal(doses, 0);
    }
  }
  console.log(
    kind,
    compared,
    JSON.stringify(finish),
    JSON.stringify(final.map((a) => a?.slice(0, 8))),
  );
}
async function mixed() {
  const b = await server(5560, observer);
  try {
    for (const kind of ["loose", "fixed", "same", "late", "raised"]) {
      const spec = task(kind),
        p = await b.open(spec, prepare);
      try {
        await p.evaluate(() => qa.start());
        for (const seat of [0, 1]) await p.evaluate(reader, { seat, at: 2100 });
        // drive.mjs compares every host and guest row before delivering finish.
        const result = JSON.parse(
          await p.evaluate(() => {
            qa.run();
            return JSON.stringify({ ...qa.result(), trace: qa.trace });
          }),
        );
        save(kind, { task: spec, result });
        compare(kind, result);
        if (kind === "same") {
          const rotations = await p.evaluate(() => {
            const rows = [];
            for (let i = 1; i <= 6; i++) {
              qa.start();
              const clean = [qa, qa.guest].every((q) =>
                q.trace[0].every(
                  (s) =>
                    !s[27].commit &&
                    !s[5] &&
                    !s[6].length &&
                    !s[7].length &&
                    !s[16].length &&
                    s[8] === null,
                ),
              );
              if (i < 6) qa.run();
              else qa.run(90);
              const { maker, finish, compared, preOverride, totals } = qa.result();
              rows.push({
                clean,
                maker,
                finish,
                compared,
                preOverride,
                totals,
                synced: JSON.stringify(qa.trace) === JSON.stringify(qa.guest.trace),
              });
            }
            return rows;
          });
          save("resets", { rotations });
          assert(rotations.every((x, i) => x.clean && x.synced && x.maker === (i + 1) % 6));
        }
      } finally {
        await p.close();
      }
    }
  } finally {
    await b.close();
  }
}
function pilotObserver(src, id) {
  src = observeSupply(src, id);
  if (!id.endsWith("/edition/party.ts")) return src;
  // Replay the 12-step pilot in level-analysis-rising.mjs only when selected.
  // As there, ground movement is unchanged. Never use this arm for panels.
  const key = "direction = ascentDirection(r) ?? direction;";
  src = patch(
    src,
    key,
    `
 if (!globalThis.study.pilot) { ` +
      key +
      ` }
 else if (r.trace?.launch && r.trace.route.length===1 && !r.tether &&
   r.rising && r.rising.tool!=="climb" && r.rested===bank &&
   !r.layer && !r.cargo && !r.mode && !r.trace.airEnded) {
   const bag=chalkSupply(scene,s.i)?.body.translation();
   if(bag&&p.y>=bag.y-40){
     const dx=bag.x-p.x;
     const cue=r.trace.cue??={at:-12};
     if(ticks-cue.at>=12){cue.at=ticks;cue.sign=Math.abs(dx)<=12?0:Math.sign(dx)}
     const m=r.rising;
     const axis=m.x+(m.hook.x-m.x)*Math.max(0,Math.min(1,(m.start-p.y)/m.rise));
     direction=m.tool==="step"&&cue.sign*(p.x-axis)>=16?0:cue.sign;
   }else r.trace.airEnded=ticks+1;
 }
 racer.requested=direction;`,
  );
  const sample = "if(p.x>=mill)t.entryTick??=ticks;";
  return patch(
    src,
    sample,
    sample +
      `
 const a=r.firstAscent;
 if(a && !t.landed){
   const gap=r.chalk&&r.shape.contactCollider(r.chalk.item.body.collider(0),1)?.distance;
   (t.flight??=[]).push([ticks,p.x,p.y,r.requested,seats[i].direction,a.tool,
      a.first,a.neutral,a.end,a.stop,r.rested,r.chalk?.doses,gap]);
   if(r.rested<bank)t.landed=ticks;
 }`,
  );
}
async function cpu() {
  const browser = await startBrowser(4560, pilotObserver);
  try {
    const w = await browser.worker(45);
    for (const pilot of [true, false]) {
      const profile = 147731;
      const spec = {
        profile,
        layout: profile % 6,
        room: Math.floor(profile / 6),
        block: 0,
        site: { stone: 3170, bag: 3088, y: 52 },
        pilot,
      };
      const row = (await w.match(spec))[1];
      save(pilot ? "pilot" : "current", { task: spec, row });
      const r = row.racers[0],
        moves = r.flight.filter((t) => t[0] > r.launch[0] && t[0] <= r.touch[0]);
      const final = moves.at(-1);
      const signs = [-1, 0, 1].map((d) => moves.filter((t) => t[4] === d).length);
      assert(
        moves.every(
          (t, i) => t[3] === t[4] && t[5] === "lift" && Math.sign(t[1] - r.flight[i][1]) === t[4],
        ),
      );
      assert.equal(final[11], 6);
      assert(Number.isFinite(final[12]) && final[12] <= 1);
      assert(r.landed > r.touch[0] && r.finish > r.landed && r.chalk === 6 && r.assists >= 3);
      assert.deepEqual(signs, pilot ? [36, 0, 46] : [0, 82, 0]);
      assert.equal(r.launch[0], 2073);
      assert.equal(r.touch[0], 2155);
      console.log(
        pilot ? "pilot" : "current",
        signs,
        r.launch,
        r.touch,
        r.landed,
        r.finish,
        row.scores,
      );
    }
  } finally {
    await browser.close();
  }
}
if (process.argv[3] !== "mixed") await cpu();
if (process.argv[3] !== "cpu") await mixed();
