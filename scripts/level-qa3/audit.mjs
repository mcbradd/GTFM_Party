// Independent terminal audit. Read the raw record without running the study's
// scoring, policy analysis, verdict, or active-duration code.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { schedule } from "../level-study/instrument.mjs";

const [root, out, mode] = process.argv.slice(2);
assert(root && out, "node scripts/level-qa3/audit.mjs STUDY REPORT.json [--prefix|--pilot]");
const pilot = mode === "--pilot",
  prefix = mode === "--prefix";
if (mode) assert(pilot || prefix);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const raw = (f) => readFileSync(join(root, f));
const lines = (b) => b.toString().trim().split(/\r?\n/).map(JSON.parse);
const read = (v) => JSON.parse(raw(v));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const m = read("manifest.json"),
  ledger = raw("events.jsonl");
const events = lines(ledger),
  deadline = 120 * m.seconds;
assert.equal(m.seconds, 45);
assert.equal(m.baseline, git("rev-parse", "161b435"));
assert.equal(m.sourceTree, git("rev-parse", `${m.baseline}:src`));
assert.equal(m.sourceTree, git("rev-parse", `${m.revision}:src`));
if (!pilot)
  assert.equal(m.protocol, git("rev-parse", `${m.revision}:docs/level-design/loop-03/protocol.md`));
const report = {
  manifest: sha(raw("manifest.json")),
  ledger: sha(ledger),
  source: m.sourceTree,
  revision: m.revision,
  seed: m.seed,
  excluded: m.exclude.length,
  mode: mode ?? "hour",
  activeMs: 0,
  elapsedMs: 0,
  levels: 0,
  races: 0,
  hypotheses: 0,
  pairs: 0,
  held: 0,
  ties: 0,
  lastTick: 0,
  delayedEnd: 0,
  arms: {},
  recipes: Array(54).fill(0),
  priorRecipes: Array(8).fill(0),
};
const old = raw("../loop-02/events.jsonl");
assert.equal(m.previous, sha(old));
assert.equal(m.previous, "865ad5ec73147d282aae30f4a50a90b2e2413657383ec5d0e80e05093d9b2324");
const blacklist = read("../loop-02/manifest.json").exclude;
assert.equal(blacklist.length, 641);
for (const e of lines(old)) if (e.type === "level") blacklist.push(e.room);
assert.equal(blacklist.length, 1096);
if (!pilot) {
  assert.ok(m.activeTargetMs >= 3600000 && !m.args.pilot && !m.args.count);
  for (const e of lines(raw("../loop-03-pilot1/events.jsonl")))
    if (e.type === "level") assert(blacklist.includes(e.room));
  for (const [name, digest] of Object.entries(m.scripts)) {
    const script = execFileSync("git", ["show", `${m.revision}:scripts/level-study/${name}.mjs`]);
    if (sha(script) === digest) continue;
    // One additional CR on the final line in the
    // simulator checkout. Verify that exact byte transformation, nothing else.
    assert(["instrument", "flight", "flight-metrics"].includes(name));
    assert.equal(sha(Buffer.concat([script.subarray(0, -1), Buffer.from("\r\n")])), digest);
    report.lineEnding ??= [];
    report.lineEnding.push(name);
  }
}
assert.deepEqual(
  m.exclude,
  [...new Set(blacklist)].sort((a, b) => a - b),
);
const omit = new Set(m.exclude),
  pool = Array.from({ length: 49152 }, (_, i) => i).filter((i) => !omit.has(i));
let seed = m.seed;
function draw(n) {
  seed = (1664525 * seed + 1013904223) % 4294967296;
  return Math.floor((seed * n) / 4294967296);
}
const expectedLayout = [
  [[728, 268], [["fixed tiny crate", 242, 300.75]], false],
  [[805, 290], [], false],
  [null, [["fixed tiny triggered bell", 228, Math.fround(306.8)]], true],
  [null, [["left dragon", 620, 269]], false],
  [0, [["fixed tiny crate", 250, 300.75]], false],
  [[728, 268], [["fixed tiny crate", 242, 300.75]], false],
];
function variants(profile, recipe, width, priorRecipe) {
  const family = profile % 6;
  const logEnd = family % 2 ? 660 + 1280 + 38 * (family % 3) + width + 242 : 0;
  const near = Math.max(2980, logEnd + 25);
  const prior = {
    stone: 3170,
    ...[
      { bag: 3270 },
      { bag: near },
      { bag: 3080, y: 237 },
      { bag: 3270, y: 237 },
      { umbrella: Math.max(logEnd + 42, 3080) },
      { bag: near, y: 237 },
      { umbrella: Math.max(logEnd + 42, 3048) },
      { bag: 3114 },
    ][priorRecipe],
  };
  const x = [3044, 3052, 3064, 3072, 3080, 3088, 3096, 3108, 3116][recipe % 9];
  const y = [237, 210, 175, 120, 78, 52][Math.floor(recipe / 9)];
  const site = { stone: 3170, bag: Math.max(x, logEnd + 25), y };
  return {
    base: undefined,
    prior,
    stock: site,
    trial: site,
    rotate1: site,
    rotate2: site,
    low: { ...site, y: 305 },
    mirror: { ...site, bag: 6160 - site.bag },
    kit1: site,
    kit2: site,
  };
}
function opening(profile, site) {
  const [parcel, pieces, trigger] = structuredClone(expectedLayout[profile % 6]);
  if (site?.stone) pieces.push(["fixed stone", site.stone, 285]);
  if (site?.bag) pieces.push(["climbing chalk", site.bag, site.y ?? 305]);
  if (site?.umbrella) pieces.push(["umbrella", site.umbrella, 293]);
  return [profile, parcel, pieces, trigger, 0];
}
function close(actual, expected) {
  assert(Math.abs(actual - expected) < 0.01, `${actual} vs ${expected}`);
}
const screen = ["base", "prior", "stock", "trial"],
  tests = ["low", "mirror", "rotate1", "rotate2", "kit1", "kit2"];
assert.deepEqual(m.approaches, ["stock", "vertical", "intercept"]);
const kit = ["fan", "lift", "vault", "step", "spring", "bounce"];
assert.deepEqual(
  m.gear.map((k) => k.mechanic),
  kit,
);
assert.deepEqual(
  m.gear.map((k) => k.word),
  ["equip fan", "equip balloon", "equip pole", "equip steps", "equip spring", "equip ball"],
);
assert.equal(m.allocation.length, 12);
for (const row of m.allocation) assert.deepEqual([...row].sort(), [0, 1, 2, 3, 4, 5]);
assert.deepEqual(m.screen, screen);
assert.deepEqual(m.tests, tests);
const seen = new Set();
let through = Date.parse(m.start),
  cursor = 0;
function take(type, profile) {
  const x = events[cursor++];
  assert.equal(x.type, type);
  if (profile !== undefined) assert.equal(x.profile, profile);
  assert(Date.parse(x.at) >= through);
  through = Date.parse(x.at);
  return x;
}
let end = 0;
while (events[cursor]?.type === "level") {
  if (prefix && !events.slice(cursor, cursor + 16).some((x) => x.type === "level-complete")) break;
  const start = take("level");
  const { profile, recipe, room, layout, priorRecipe } = start;
  assert.equal(profile, room * 6 + layout);
  assert(room >= 0 && room < 49152 && !seen.has(room));
  seen.add(room);
  const index = report.levels;
  assert.equal(start.count, index);
  close(start.activeMs, report.activeMs);
  if (!pilot) {
    assert(report.activeMs < m.activeTargetMs);
    const k = index + draw(pool.length - index);
    [pool[index], pool[k]] = [pool[k], pool[index]];
    assert.deepEqual(
      [room, layout, recipe, priorRecipe],
      [pool[index], draw(6), draw(54), draw(8)],
    );
  }
  const width = 610 + 30 * ((137 * profile + room) % 7);
  const designs = variants(profile, recipe, width, priorRecipe);
  assert.deepEqual(start.site, designs.trial);
  report.recipes[recipe]++;
  report.priorRecipes[priorRecipe]++;
  const obs = screen.map(() => take("observation", profile));
  let hyp, verdict;
  if (events[cursor].type === "hypothesis") {
    hyp = take("hypothesis", profile);
    assert(hyp.pairs.length && hyp.hypothesis);
    assert.deepEqual(hyp.tests, tests);
    for (const arm of tests) {
      const entry = take("observation", profile);
      assert.equal(entry.arm, arm);
      obs.push(entry);
    }
    verdict = take("verdict", profile);
    assert.equal(verdict.results.length, hyp.pairs.length);
    report.hypotheses++;
    report.pairs += hyp.pairs.length;
    report.held += verdict.results.filter((t) => t.support).length;
  } else take("no-dominance", profile);
  const finish = take("level-complete", profile);
  report.levels++;
  assert.deepEqual(
    obs.map((e) => e.arm),
    hyp ? [...screen, ...tests] : screen,
  );
  const bytes = raw(`levels/${profile}.jsonl.gz`);
  assert.equal(sha(bytes), finish.sha256);
  const matches = lines(gunzipSync(bytes));
  assert.equal(matches.length, obs.length * 2);
  const speed = matches[0].rows[0].wpm;
  assert.equal(speed.length, 6);
  const intervals = [];
  for (const ev of obs) {
    const { arm } = ev;
    assert(ev.note && ev.course);
    const shift = arm === "rotate1" ? 1 : arm === "rotate2" ? 2 : 0;
    const mixed = !["base", "prior", "stock"].includes(arm);
    const blocks = matches.filter((x) => x.arm === arm).sort((a, b) => a.block - b.block);
    assert.deepEqual(
      blocks.map((x) => x.block),
      [0, 1],
    );
    report.arms[arm] ??= {
      races: 0,
      makers: 0,
      finishes: 0,
      wipeouts: 0,
      contacts: 0,
      simultaneous: 0,
      claims: 0,
      credited: 0,
      accepted: 0,
      doses: 0,
      denied: 0,
      pending: 0,
      withoutChalk: 0,
      airborne: 0,
      altered: 0,
      firstLaunch: 0,
      afterLaunch: 0,
      assigned: 0,
      flownAssigned: 0,
      attempted: 0,
      noLaunch: 0,
      spent: 0,
    };
    const summary = report.arms[arm];
    const arrivals = [];
    let contacts = 0,
      makers = 0,
      wins = 0,
      claims = 0;
    for (const task of blocks) {
      const { rows, site, block } = task;
      assert.deepEqual(
        [task.profile, task.layout, task.room, task.recipe],
        [profile, layout, room, recipe],
      );
      assert.equal(task.priorRecipe, priorRecipe);
      const assignment = arm === "kit1" || arm === "kit2";
      if (assignment) {
        assert.deepEqual(task.kits, m.gear);
        assert.equal(task.kitShift, arm === "kit1" ? 0 : 3);
      } else assert(!task.kits);
      assert.equal(rows.length, 6);
      assert.deepEqual(site, designs[arm]);
      assert.equal(task.mixed ?? false, mixed);
      assert.equal(task.shift ?? 0, shift);
      const total = Array(6).fill(0);
      for (const [maker, r] of rows.entries()) {
        report.races++;
        summary.races++;
        assert.deepEqual(
          [r.profile, r.room, r.maker, r.right - r.left],
          [profile, room, maker, width],
        );
        assert.equal(r.hash, ev.course);
        assert.deepEqual(r.wpm, speed);
        assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.slice(8))), opening(profile, site));
        const plan = schedule[6 * block + maker].map((n) => (mixed ? (n + shift) % 3 : 0));
        assert.deepEqual(r.approach, plan);
        assert.deepEqual(
          r.assigned,
          assignment
            ? m.allocation[6 * block + maker].map((i) => kit[(i + task.kitShift) % 6])
            : [],
        );
        assert.deepEqual(
          r.policies,
          plan.map((_, i) => (block ? (13 - i - maker) % 6 : (maker + i) % 6)),
        );
        assert.equal(r.racers.length, 6);
        const clock = r.racers.map((p) => p.finish);
        const last = Math.max(...clock.map((t) => t ?? deadline));
        assert(last <= r.ticks && r.ticks <= deadline && r.ticks - last <= 1);
        report.delayedEnd += r.ticks - last;
        if (clock.every((t) => t === null)) summary.wipeouts++;
        const draws = r.draws;
        for (const d of draws) {
          assert(d.tick % 6 === 0 && d.due > d.tick);
          if (d.submitted === undefined) {
            summary.pending++;
            continue;
          }
          assert.equal(d.submitted, Math.ceil(d.due / 6) * 6);
          assert(d.submitted < r.ticks);
          if (!d.accepted) summary.denied++;
        }
        const chalk = draws.filter((d) => d.phrase === "climbing chalk" && d.accepted);
        assert(chalk.length <= 1);
        claims += chalk.length;
        summary.claims += chalk.length;
        const src = r.racers.find((p) => p.firstBag)?.firstBag;
        const bag = src ? [src[0], src[1], src[2], src[3], src[6]] : null;
        arrivals.push(bag);
        if (site?.bag) {
          assert.equal(chalk.length, 0);
          assert.deepEqual(bag, [1, site.bag, site.y ?? 305, null, 0]);
        } else if (chalk.length)
          assert.deepEqual([bag[0], bag[3]], [chalk[0].submitted + 1, chalk[0].seat]);
        else assert.equal(bag, null);
        const picked = new Set();
        let simultaneous = false;
        for (const [seat, p] of r.racers.entries()) {
          const t = clock[seat];
          const beats = t === null ? 0 : clock.filter((u) => u === null || u > t).length;
          const points = beats + (maker === seat ? (t === null ? -5 : 1) : 0);
          total[seat] += points;
          assert.equal(r.scores[seat], points);
          assert.equal(r.totals[seat], total[seat]);
          if (t !== null) {
            assert(Number.isInteger(t) && t > 0 && p.assists >= 3);
            report.ties += clock.slice(0, seat).filter((u) => u === t).length;
            if (t === deadline) report.lastTick++;
            wins++;
            summary.finishes++;
            if (seat === maker) {
              makers++;
              summary.makers++;
            }
            if (!p.chalk) summary.withoutChalk++;
          }
          assert.deepEqual(
            p.built,
            draws.filter((d) => d.seat === seat && d.accepted).map((d) => d.phrase),
          );
          assert(p.built.length <= 7 && p.used.every((s) => p.built.includes(s)));
          assert.equal(p.assists, p.used.length);
          summary.accepted += p.built.length;
          summary.credited += p.assists;
          if (p.launchPlan !== undefined) {
            assert(plan[seat] !== 0 && p.firstBag && p.launchPlan >= p.firstBag[0]);
            summary.attempted++;
          }
          if (!p.launch) summary.noLaunch++;
          else summary.firstLaunch++;
          if (p.air) {
            const a = p.air;
            assert(plan[seat] !== 0 && p.launch && p.route[0][5] === a.tool && p.firstBag);
            assert(
              p.launch[0] < a.first && a.first <= a.last && a.last <= (p.chalkTick ?? deadline),
            );
            assert(!p.launch[3] && !["line", "climb", "chalk"].includes(a.tool));
            assert.equal(a.active, a.left + a.right + a.neutral);
            assert(
              a.active > 0 &&
                a.changed >= 0 &&
                a.changed <= a.active &&
                a.active <= a.last - a.first + 1,
            );
            if (plan[seat] === 1) assert.equal(a.neutral, a.active);
            summary.airborne++;
            if (a.changed) summary.altered++;
          }
          if (assignment) {
            summary.assigned++;
            if (p.route[0]?.[5] === r.assigned[seat]) summary.flownAssigned++;
          }
          if (p.nearest)
            assert(
              p.launch &&
                p.nearest[0] >= p.launch[0] &&
                p.nearest[0] <= (p.chalkTick ?? deadline) &&
                p.nearest[3] <= 180.01,
            );
          if (p.chalkTick && p.launch && p.chalkTick > p.launch[0]) summary.afterLaunch++;
          if (p.chalk) summary.spent++;
          assert.equal(p.chalkTick, p.touch?.[0]);
          if (p.touch) {
            const [tick, , , x, y, creator, doses, layer] = p.touch;
            assert.deepEqual([x, y, creator, doses, layer], [bag[1], bag[2], bag[3], 6, bag[4]]);
            assert(tick >= bag[0]);
            contacts++;
            summary.contacts++;
            if (picked.has(tick)) simultaneous = true;
            picked.add(tick);
          }
          assert.equal(p.launch?.[0], p.route[0]?.[0]);
          if (p.launch) assert.equal(p.launch[4], (p.chalkTick ?? Infinity) <= p.launch[0]);
          const launches = p.route.filter((x) => x[5] === "chalk");
          assert.equal(launches.length, p.chalk);
          assert(p.chalk <= 6);
          for (const x of launches) assert(p.chalkTick < x[0] && x[4] === bag[3]);
          summary.doses += p.chalk;
        }
        if (simultaneous) summary.simultaneous++;
        const lo = Date.parse(tests.includes(arm) ? hyp.at : start.at);
        const hi = Date.parse(ev.at);
        assert(r.startedMs >= lo - 10 && r.startedMs <= hi + 10);
        for (const [a, b] of r.intervals) {
          assert(a >= r.startedMs && b > a && a >= lo - 10 && b <= hi + 10);
          intervals.push([a, b]);
        }
      }
    }
    assert.deepEqual(
      [contacts, makers, wins, claims, arrivals],
      [
        ev.stats.contacts,
        ev.stats.makerFinishes,
        ev.stats.finishes,
        ev.stats.builderClaims,
        ev.stats.arrivals,
      ],
    );
  }
  // No double-counting concurrent workers, no setup, no gaps, no partial levels.
  intervals.sort((a, b) => a[0] - b[0]);
  assert(intervals.length && intervals[0][0] >= end);
  const prev = report.activeMs;
  for (const [a, b] of intervals) {
    if (b <= end) continue;
    report.activeMs += b - Math.max(a, end);
    end = b;
  }
  close(finish.levelMs, report.activeMs - prev);
  close(finish.activeMs, report.activeMs);
  assert.deepEqual(
    [finish.count, finish.races, finish.triggered, finish.pairs, finish.held],
    [report.levels, report.races, report.hypotheses, report.pairs, report.held],
  );
}
if (!prefix) {
  const final = take("complete");
  assert.equal(cursor, events.length);
  assert.equal(readdirSync(join(root, "levels")).length, report.levels);
  assert.deepEqual(
    [final.count, final.races, final.triggered, final.pairs, final.held],
    [report.levels, report.races, report.hypotheses, report.pairs, report.held],
  );
  close(final.activeMs, report.activeMs);
  assert(report.activeMs >= m.activeTargetMs);
}
report.elapsedMs = through - Date.parse(m.start);
assert(report.elapsedMs >= report.activeMs);
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(report);
