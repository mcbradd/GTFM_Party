// Initial 01. Signed v2 acceptance rules for six-CPU, untimed Demo only.
// Run discovery before fresh. Never load fresh room IDs for the discovery check.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { archive, compare, metrics, readArm, summarize } from "./level-analysis-demo.mjs";
import { draw } from "./level-analysis-demo-draw.mjs";

const baseSource = "fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004";
export const family = (tool) =>
  ["lift", "flap", "vault", "fan"].includes(tool)
    ? "steering"
    : ["step", "spring", "bounce", "thrust"].includes(tool)
      ? "straight"
      : tool === "line"
        ? "line"
        : "other";
const classes = ["steering", "straight", "line"];
const offset = (r) => [0, 92, 116][(r.room + r.turn) % 3];
const tally = (a, fn) => a.filter(fn).length;
const total = (a, fn) => a.reduce((s, p) => s + fn(p), 0);
const avg = (a, fn) => (a.length ? total(a, fn) / a.length : null);
const group = (a, key, fn) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, key)).map(([k, v]) => [k, fn(v)]));
const speed = (p) => (p.wpm < 30 ? "under30" : "other");
const seats = (r) => r.entrants;
const raw = (dir, room) => JSON.parse(gunzipSync(readFileSync(join(dir, `${room}.json.gz`)))).rows;
const both = (seats, qualifies) =>
  new Set(seats.filter((p) => p.side && qualifies(p)).map((p) => p.side)).size === 2;
const split = (r, first) => both(r.entrants, (p) => p.finish !== null && p.finish <= first + 120);
const owner = (first, seat) =>
  !first ? "none" : first[4] === seat ? "own" : first[4] === null ? "world" : "borrowed";
const winningSides = (matches) => {
  const complete = matches.filter((m) => m.races.length === 6 && !m.races.at(-1).censored);
  return {
    rooms: complete.length,
    bothFirsts: tally(complete, (m) => both(m.races.flatMap(seats), (p) => p.win > 0)),
  };
};

// Reject any collector that silently substituted a treatment for a production launch.
// Preserve raw coordinates, first finish ticks, credits, claims, scores and totals.
function enrich(record, dir, built, rotation) {
  const { manifest: m, matches } = record;
  assert.equal(m.arm, "control");
  assert.equal(m.censor, 14400);
  if (!built) assert.equal(m.src, baseSource);
  else assert.notEqual(m.src, baseSource);
  const errors = [],
    censored = [];
  for (const match of matches) {
    const rows = raw(dir, match.room);
    const predicted = rotation ? raw(rotation, match.room) : null;
    if (predicted) assert.equal(rows.length, predicted.length);
    for (const [i, r] of rows.entries()) {
      const round = match.races[i];
      const { generation, upperOffset, ...geometry } = r.geometry;
      if (built) {
        assert.ok(r.hash.startsWith("#race=7."));
        assert.equal(generation, 7);
        assert.equal(upperOffset, offset(round));
      } else assert.ok(r.hash.startsWith("#race=6."));
      if (predicted)
        assert.deepEqual(
          { ...r, geometry, hash: r.hash.replace(/^#race=7\./, "#race=6.") },
          predicted[i],
          `Rotation mismatch in room ${r.room} turn ${i + 1}`,
        );
      if (r.censored) censored.push({ room: r.room, turn: i + 1, unplayed: 5 - i });
      round.exceptionalDrafts = r.draws.filter((d) => d.accepted !== true);
      for (const [j, p] of r.racers.entries()) {
        const q = round.entrants[j];
        const claims = r.draws.filter((d) => d.seat === j);
        Object.assign(q, {
          family: family(q.tool),
          owner: owner(p.route[0], j),
          creator: p.route[0]?.[4],
          denied: tally(claims, (d) => d.accepted === false),
          pending: tally(claims, (d) => !d.submitted),
          failed: tally(p.climbs, (c) => c.failed || !c.landed),
          beats:
            p.finish === null
              ? null
              : tally(r.racers, (t) => t.finish === null || t.finish > p.finish),
        });
        if (!q.side || q.failed || !p.finish || q.pending || q.denied)
          errors.push({
            room: r.room,
            turn: i + 1,
            seat: j + 1,
            tool: q.tool,
            finish: p.finish,
            side: q.side,
            rejected: q.denied,
            pending: q.pending,
            at: p.at,
            climbs: p.climbs.filter((c) => c.failed || !c.landed),
          });
      }
    }
  }
  return { errors, censored };
}

function stats(a) {
  const winners = a.filter((p) => p.win > 0);
  return {
    starts: a.length,
    finishes: tally(a, (p) => p.finish !== null),
    wins: total(winners, (p) => p.win),
    close: tally(a, (p) => p.close),
    strictBeats: total(a, (p) => p.beats ?? 0),
    left: tally(a, (p) => p.side === "left"),
    right: tally(a, (p) => p.side === "right"),
    denied: total(a, (p) => p.denied),
    pending: total(a, (p) => p.pending),
    failed: total(a, (p) => p.failed),
    finish: avg(
      a.filter((p) => p.finish !== null),
      (p) => p.finish,
    ),
  };
}
function groups(a) {
  return {
    overall: stats(a),
    families: group(a, (p) => p.family, stats),
    tool: group(a, (p) => p.tool, stats),
    ownership: group(a, (p) => p.owner, stats),
    lines: group(
      a.filter((p) => p.tool === "line"),
      (p) => p.owner,
      stats,
    ),
    speed: group(a, speed, stats),
    seat: group(a, (p) => p.seat + 1, stats),
    maker: group(a, (p) => (p.maker ? "maker" : "others"), stats),
  };
}
export function allArm(matches) {
  const rounds = matches.flatMap((m) => m.races);
  return {
    ...summarize(matches),
    winningSides: winningSides(matches),
    groups: groups(rounds.flatMap(seats)),
    byPlacement: group(rounds, offset, (rs) => groups(rs.flatMap(seats))),
    byBlock: group(
      rounds,
      (r) => r.block,
      (rs) => ({
        wins: tally(rs, (r) => Number.isFinite(r.first)),
        families: group(rs.flatMap(seats), (p) => p.family, stats),
      }),
    ),
    signatures: group(rounds.flatMap(seats), (p) => p.signature, stats),
  };
}
function changes(ps) {
  const before = stats(ps.map((q) => q.a)),
    after = stats(ps.map((q) => q.b));
  const fixed = tally(ps, (p) => p.b.finish <= p.end);
  return {
    before,
    after,
    closeChange: (after.close - before.close) / ps.length,
    fixedClose: fixed,
    fixedChange: (fixed - before.close) / ps.length,
    slower: tally(ps, (p) => p.delta > 0),
    accelerated: tally(ps, (p) => p.delta < 0),
    seconds: avg(ps, (p) => p.delta / 120),
    worst: Math.max(...ps.map((p) => p.delta)),
    delay360: tally(ps, (p) => p.delta >= 360),
    lostClose: tally(ps, (p) => p.a.close && !p.b.close),
    gainedClose: tally(ps, (p) => !p.a.close && p.b.close),
    lostPlace: tally(ps, (p) => p.b.beats < p.a.beats),
    gainedPlace: tally(ps, (p) => p.b.beats > p.a.beats),
    changedFamily: tally(ps, (p) => p.a.family !== p.b.family),
    changedOwnership: tally(ps, (p) => p.a.owner !== p.b.owner),
    changedAuthor: tally(ps, (p) => p.a.creator !== p.b.creator),
    changedTool: tally(ps, (p) => p.a.tool !== p.b.tool),
    changedPath: tally(ps, (p) => p.a.signature !== p.b.signature),
  };
}
export function pairedGroups(ps) {
  return {
    overall: changes(ps),
    family: group(ps, (p) => p.a.family, changes),
    tool: group(ps, (p) => p.a.tool, changes),
    ownership: group(ps, (p) => p.a.owner, changes),
    maker: group(ps, (p) => (p.a.maker ? "maker" : "others"), changes),
    makerSeat: group(
      ps.filter((p) => p.a.maker),
      (p) => p.a.seat + 1,
      changes,
    ),
    seat: group(ps, (p) => p.a.seat + 1, changes),
    speed: group(ps, (p) => speed(p.a), changes),
    slowTool: group(
      ps.filter((p) => p.a.wpm < 30),
      (p) => p.a.tool,
      changes,
    ),
    slowSeat: group(
      ps.filter((p) => p.a.wpm < 30),
      (p) => p.a.seat + 1,
      changes,
    ),
  };
}
export function pairedRounds(rs) {
  const breakdown = (which) => ({
    gained: tally(rs, (p) => !p.a.split && which(p)),
    lost: tally(rs, (p) => p.a.split && !which(p)),
    newWithoutFaster: tally(rs, (p) => !p.a.split && which(p) && p.allLate),
  });
  const before = metrics(rs.map((p) => p.a)),
    after = metrics(rs.map((p) => p.b));
  return {
    before,
    after,
    count: rs.length,
    primary: breakdown((p) => p.b.split),
    fixed: breakdown((p) => p.fixed),
    priorCutoff: tally(rs, (p) => p.fixed),
    allLate: tally(rs, (p) => p.allLate),
    newOnlyLate: tally(rs, (p) => p.allLate && !p.a.split && p.b.split && !p.fixed),
  };
}

function audit(original, candidate, baseDir, builtDir, rotation) {
  const { matches: a } = original,
    { matches: b } = candidate;
  const inputs = {
    before: enrich(original, baseDir, false),
    after: enrich(candidate, builtDir, true, rotation),
  };
  const pairs = [],
    rounds = [],
    alerts = [];
  for (const [i, m] of a.entries())
    for (const r of m.races) {
      const t = b[i].races[r.turn];
      if (!t) continue;
      assert.equal(r.id, t.id);
      const pending = r.censored || t.censored;
      const code = { room: r.room, turn: r.turn + 1, shift: offset(r) };
      const ps = r.entrants.map((p, j) => {
        const q = t.entrants[j];
        const id = { ...code, seat: j + 1 };
        if (
          q.denied > p.denied ||
          q.failed > p.failed ||
          q.pending > p.pending ||
          !q.finish ||
          !q.side ||
          (q.finish && p.finish && q.finish - p.finish >= 360)
        ) {
          const details = (d) => {
            const row = raw(d, r.room)[r.turn],
              runner = row.racers[j];
            return {
              draws: row.draws.filter((v) => v.seat === j || v.phrase === "climbing chalk"),
              route: runner.route,
              finish: runner.finish,
              credits: runner.credits,
              roof: runner.roof,
              at: runner.at,
            };
          };
          alerts.push({ ...id, before: details(baseDir), after: details(builtDir) });
        }
        return {
          ...id,
          a: p,
          b: q,
          end: r.first + 120,
          delta: pending ? null : q.finish - p.finish,
        };
      });
      if (pending) continue;
      pairs.push(...ps);
      rounds.push({
        ...code,
        a: r,
        b: t,
        fixed: split(t, r.first),
        allLate: ps.every((p) => p.delta > 0),
      });
    }
  const effect = compare(a, b),
    before = allArm(a),
    after = allArm(b);
  assert.equal(effect.pairedComplete, rounds.length);
  const matched = pairedRounds(rounds);
  const timely = pairedGroups(pairs);
  const wins = after.groups.overall.wins;
  const users = after.main.left + after.main.right;
  const familyGuard = Object.fromEntries(
    classes.map((k) => {
      const cohort = timely.family[k];
      const share = (after.groups.families[k]?.wins ?? 0) / wins;
      return [
        k,
        {
          share,
          min: share >= 0.1 - 1e-12,
          max: share < 2 / 3 - 1e-12,
          retained:
            !!cohort && (cohort.before.close - cohort.after.close) * 20 <= cohort.before.starts,
        },
      ];
    }),
  );
  const delta = after.main.split - before.main.split;
  const interval = effect.intervals.split;
  const gap = (m) => Math.abs(m.main.leftWins - m.main.rightWins) / m.groups.overall.wins;
  const controls = {
    scheduled: delta * 20 >= a.length * 6,
    interval: interval.lower > 0,
    fixedCutoff: (matched.priorCutoff - matched.before.split) * 20 >= rounds.length,
    medianFirst: matched.after.firstMedian * 20 <= matched.before.firstMedian * 21,
    medianLast: matched.after.lastMedian * 20 <= matched.before.lastMedian * 21,
    left: users > 0 && after.main.left * 5 >= users,
    right: users > 0 && after.main.right * 5 >= users,
    closerFirstShare: gap(after) < gap(before),
    familyShares: classes.every((k) => familyGuard[k].min && familyGuard[k].max),
    originalFamilyClose: classes.every((k) => familyGuard[k].retained),
  };
  return {
    before,
    after,
    effect,
    matched,
    timely,
    inputs,
    alerts,
    byPlacement: group(pairs, (p) => p.shift, pairedGroups),
    placementRounds: group(rounds, (p) => p.shift, pairedRounds),
    splits: rounds.map(({ a, b, allLate, fixed, room, turn, shift }) => ({
      room,
      turn,
      shift,
      before: a.split,
      after: b.split,
      fixed,
      allLate,
    })),
    changedTools: group(pairs, (p) => p.a.tool + "/" + p.b.tool, changes),
    changedOwners: group(pairs, (p) => p.a.owner + "/" + p.b.owner, changes),
    familyGuard,
    controls,
    steeringMajorityEveryBlock: Object.values(after.byBlock).every(
      (x) => (x.families.steering?.wins ?? 0) > x.wins / 2,
    ),
    numericPass: Object.values(controls).every(Boolean),
    // Access, repeat failures, rendering and other nonnumerical checks require separate evidence.
  };
}

if (import.meta.main) {
  const [stage, baseline, candidate, extra, output] = process.argv.slice(2);
  assert(["discovery", "fresh"].includes(stage));
  const common = stage === "discovery";
  const reference = common
    ? null
    : JSON.parse(gunzipSync(readFileSync(join(extra, "report.json.gz"))));
  if (!common) {
    assert.equal(reference.stage, "discovery");
    assert.equal(reference.exact, 126);
    assert.equal(reference.src, JSON.parse(readFileSync(join(candidate, "manifest.json"))).src);
  }
  const rooms = draw(stage, 0, common ? 3 : 6);
  const original = readArm(baseline, rooms, "control"),
    built = readArm(candidate, rooms, "candidate");
  if (common) {
    const diagnostic = readArm(extra, rooms, "rotation");
    assert.equal(diagnostic.manifest.arm, "rotation");
    assert.equal(diagnostic.manifest.src, baseSource);
  }
  const statsReport = audit(original, built, baseline, candidate, common ? extra : null);
  const report = { stage, src: built.manifest.src, ...statsReport };
  if (common) {
    assert.equal(report.matched.count, 126);
    report.exact = 126;
  } else {
    report.corroborated = reference.after.main.split > reference.before.main.split;
    report.numericPass &&= report.corroborated;
  }
  archive({ report, seats: { original, built } }, output);
  console.log(
    stage,
    report.exact,
    report.numericPass,
    report.controls,
    report.familyGuard,
    report.before.main.split,
    report.after.main.split,
    report.effect.intervals.split,
    report.matched.priorCutoff,
    report.steeringMajorityEveryBlock,
    report.inputs.after.censored,
    report.alerts.length,
  );
}
