// #3. Passive preflight on the registered bank trial. No new room draws or gameplay.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { family, pairedGroups } from "./level-accept-demo.mjs";
import { archive, compare, metrics, readArm } from "./level-analysis-demo.mjs";
import { draw } from "./level-analysis-demo-draw.mjs";

const release = "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95";
const original = "fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004";
const count = (a, f) => a.filter(f).length;
const sum = (a, f) => a.reduce((s, p) => s + f(p), 0);
const group = (a, k, f) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, k)).map(([k, v]) => [k, f(v)]));
const changed = (p) => [1, 5, 6].includes(p.turn);
const speed = (p) => (p.a.wpm < 30 ? "slow" : "other");
const close = (r, field, cut = r.first) =>
  new Set(
    r.entrants
      .filter((p) => p.finish && p.finish <= cut + 120 && p[field] != null)
      .map((p) => p[field]),
  ).size === 2;
const zip = (d) => d.phrase === "long zip line" && d.accepted === false;
const slow = (ps) => ps.filter((p) => speed(p) === "slow");

// Reuse the signed Demo verifier for clock, physical routes, score and layout checks.
export function panel(dir, ids, source, arm) {
  const mode = source === original ? "control" : source === release ? "candidate" : "bank";
  const { matches, manifest: m } = readArm(dir, ids, mode);
  assert.equal(m.src, source);
  assert.equal(m.arm, arm);
  assert.equal(m.censor, 14400);
  for (const match of matches) {
    const rows = JSON.parse(gunzipSync(readFileSync(join(dir, `${match.room}.json.gz`)))).rows;
    for (const r of match.races) {
      const raw = rows[r.turn];
      for (const [i, p] of r.entrants.entries()) {
        const q = raw.racers[i],
          attempts = raw.draws.filter((d) => d.seat === i);
        const support = q.supports?.find(([, o, t]) => o != null && t <= q.farTick);
        const claims = raw.draws
          .filter((d) => d.seat !== i && d.accepted === true)
          .map((d) => [d.seat + 1, d.phrase, d.submitted]);
        Object.assign(p, {
          family: family(p.tool),
          attempts,
          claims,
          submitted: count(attempts, (d) => d.submitted != null),
          denied: count(attempts, (d) => d.accepted === false),
          pending: count(attempts, (d) => d.submitted == null),
          zip: attempts.some(zip),
          owner: !q.route.length
            ? "none"
            : q.route[0][4] === i
              ? "own"
              : q.route[0][4] != null
                ? "borrowed"
                : "world",
          creator: q.route[0]?.[4],
          failed: count(q.climbs, (c) => c.failed || !c.landed),
          beats:
            p.finish == null
              ? null
              : count(r.entrants, (o) => o.finish == null || o.finish > p.finish),
          inlet: q.farTick ? (support ? "support" : "other") : null,
          support,
          wet: q.waterTicks[0],
          long: !!q.farTick && !support && q.waterTicks[0] > 36,
          uses: q.credits,
        });
      }
      r.inlet = close(r, "inlet");
      assert.equal(r.split, close(r, "side"));
    }
  }
  return matches;
}

function severe(ps) {
  const summarize = (dir) => {
    const adjacent = ps.filter((p) => (dir === 1 ? !p.a.zip && p.b.zip : p.a.zip && !p.b.zip));
    const large = adjacent.filter((p) => dir * p.delta >= 360);
    const cases = large.filter((p) => dir * p.beats < 0 || dir * p.last >= 360);
    return {
      starts: adjacent.length,
      large: large.length,
      severe: cases.length,
      rooms: new Set(cases.map((p) => p.room)).size,
      seats: group(
        cases,
        (p) => p.seat,
        (x) => x.length,
      ),
      turns: group(
        cases,
        (p) => p.turn,
        (x) => x.length,
      ),
      ids: cases.map((p) => [p.room, p.turn, p.seat]),
    };
  };
  const loss = summarize(1),
    reversal = summarize(-1),
    net = loss.severe - reversal.severe;
  return {
    starts: ps.length,
    prior: count(ps, (p) => p.a.zip),
    next: count(ps, (p) => p.b.zip),
    loss,
    reversal,
    net,
    excess: ps.length ? net / ps.length : null,
    exceeds: loss.rooms >= 2 && net * 50 > ps.length,
  };
}

function rates(ps) {
  const rule = (k) => {
    const xs = ps.map((p) => p[k]);
    const denied = sum(xs, (p) => p.denied),
      submitted = sum(xs, (p) => p.submitted);
    return {
      denied,
      submitted,
      rate: submitted ? denied / submitted : null,
      pending: sum(xs, (p) => p.pending),
      zipSeats: count(xs, (p) => p.zip),
      zipDrafts: sum(xs, (p) => count(p.attempts, zip)),
      long: count(xs, (p) => p.long),
      wetTicks: sum(xs, (p) => p.wet),
      creekTicks: sum(xs, (p) => p.waterTicks),
      support: count(xs, (p) => p.support),
      borrowed: count(xs, (p) => p.support && p.support[1] !== p.seat),
      third: count(xs, (p) => p.third),
      beats: sum(xs, (p) => p.beats),
    };
  };
  const before = rule("a"),
    after = rule("b");
  const wetDelta = after.long - before.long;
  const delays = ps.map((p) => p.delta).sort((a, b) => a - b);
  const net = after.denied * before.submitted - before.denied * after.submitted;
  const denom = before.submitted * after.submitted;
  return {
    starts: ps.length,
    before,
    after,
    wetDelta,
    wetRate: ps.length ? wetDelta / ps.length : null,
    rejectionDiff: denom ? net / denom : null,
    rejectionOK: denom ? net * 50 <= denom : null,
    delayTicks: sum(ps, (p) => p.delta),
    typingTicks: sum(ps, (p) => p.b.typing - p.a.typing),
    meanDelay: ps.length ? sum(ps, (p) => p.delta) / ps.length : null,
    tail: delays[Math.ceil(ps.length * 0.95) - 1],
    max: delays.at(-1),
    delays: count(ps, (p) => p.delta >= 360),
    recoveries: count(ps, (p) => p.delta <= -360),
  };
}

// Branch attribution can only be known with the optional submission observer.
// Other successful words give chronology but are not evidence of a conflict.
function detail(p) {
  return {
    finish: p.finish,
    score: p.score,
    beats: p.beats,
    far: p.far,
    creek: p.creek,
    bank: p.bank,
    wet: p.wet,
    creekTicks: p.waterTicks,
    typing: p.typing,
    mill: p.mill,
    roof: p.roof,
    third: p.third,
    uses: p.uses,
    tool: p.tool,
    side: p.side,
    support: p.support,
    owner: p.owner,
    wordOrder: p.attempts.map((d) => ({
      phrase: d.phrase,
      drafted: [d.tick, d.x, d.y],
      corrections: d.corrections,
      submitted: d.submitted,
      accepted: d.accepted,
      denial: d.accepted === false ? (d.attempt?.reason ?? "unknown") : undefined,
      positionAtSubmission: d.attempt?.position,
      attempt: d.attempt && { ...d.attempt, tests: undefined },
    })),
    otherClaims: p.claims,
  };
}

export function comparison(a, b, interval = true) {
  const pairs = [],
    rs = [],
    alerts = [],
    unmatched = [];
  const mapping = (ms) =>
    ms.map((m) => ({
      ...m,
      races: m.races.map((r) => ({
        ...r,
        split: r.inlet,
        entrants: r.entrants.map((p) => ({ ...p, side: p.inlet })),
      })),
    }));
  assert.deepEqual(
    a.map((m) => m.room),
    b.map((m) => m.room),
  );
  for (const [i, m] of a.entries())
    for (let t = 0; t < 6; t++) {
      const x = m.races[t],
        y = b[i].races[t],
        id = { room: m.room, turn: t + 1 };
      if (!x || !y || x.censored || y.censored)
        unmatched.push({
          ...id,
          before: x?.entrants.map((p) => p.finish),
          after: y?.entrants.map((p) => p.finish),
        });
      if (!x || !y) continue;
      assert.equal(x.id, y.id);
      const complete = !x.censored && !y.censored;
      const seats = x.entrants.map((p, j) => {
        const q = y.entrants[j];
        assert.equal(p.wpm, q.wpm);
        const delta = p.finish && q.finish ? q.finish - p.finish : null;
        const last = complete ? y.last - x.last : null;
        const beats = complete ? q.beats - p.beats : null;
        const info = { ...id, seat: j + 1, delta, last, beats, wpm: p.wpm };
        if (
          Math.abs(delta) >= 360 ||
          p.zip !== q.zip ||
          p.denied ||
          q.denied ||
          p.pending ||
          q.pending ||
          !p.finish ||
          !q.finish
        )
          alerts.push({ ...info, before: detail(p), after: detail(q) });
        return { ...info, a: p, b: q, end: x.first + 120 };
      });
      if (!complete) continue;
      pairs.push(...seats);
      rs.push({ ...id, a: x, b: y, allLate: seats.every((p) => p.delta > 0) });
    }
  const shifted = pairs.filter(changed);
  const base = metrics(rs.map((r) => r.a)),
    candidate = metrics(rs.map((r) => r.b));
  const matched = (field) => ({
    before: count(rs, (r) => close(r.a, field)),
    after: count(rs, (r) => close(r.b, field)),
    priorCutoff: count(rs, (r) => close(r.b, field, r.a.first)),
    gained: count(rs, (r) => !close(r.a, field) && close(r.b, field)),
    lost: count(rs, (r) => close(r.a, field) && !close(r.b, field)),
    allLateGains: count(rs, (r) => r.allLate && !close(r.a, field) && close(r.b, field)),
  });
  const scheduled = (ms) => {
    const races = ms.flatMap((m) => m.races);
    return {
      ...metrics(races),
      inlet: count(races, (r) => r.inlet),
      opportunities: ms.length * 6,
      completed: count(ms, (m) => !m.races.at(-1).censored),
      families: group(
        races.flatMap((r) => r.entrants),
        (p) => p.family,
        (x) => ({
          starts: x.length,
          wins: sum(x, (p) => p.win),
          beats: sum(x, (p) => p.beats ?? 0),
          finishes: count(x, (p) => p.finish),
        }),
      ),
    };
  };
  return {
    before: scheduled(a),
    after: scheduled(b),
    unmatched,
    intervals: interval
      ? {
          inlet: compare(mapping(a), mapping(b)).intervals.split,
          piers: compare(a, b).intervals.split,
        }
      : null,
    matched: {
      base,
      candidate,
      inlet: matched("inlet"),
      piers: matched("side"),
      allLate: count(rs, (r) => r.allLate),
    },
    starts: rates(pairs),
    slow: rates(slow(pairs)),
    maker: rates(pairs.filter((p) => p.a.maker)),
    changed: rates(shifted),
    slowChanged: rates(slow(shifted)),
    byTurn: group(pairs, (p) => p.turn, rates),
    bySeat: group(shifted, (p) => p.seat, rates),
    bySpeed: group(shifted, speed, (ps) => group(ps, (p) => p.seat, rates)),
    d1: severe(slow(shifted)),
    d1ByTurn: group(slow(shifted), (p) => p.turn, severe),
    d1BySeat: group(slow(shifted), (p) => p.seat, severe),
    originalGroups: pairedGroups(pairs),
    originalSlowGroups: pairedGroups(slow(pairs)),
    changedSlowGroups: pairedGroups(slow(shifted)),
    alerts,
  };
}

if (import.meta.main) {
  const [root, out] = process.argv.slice(2);
  const set = (name, ids) => {
    const x = panel(join(root, `control${name}`), ids, release, "control");
    const y = panel(join(root, `freight${name}`), ids, release, "freight");
    return [x, y];
  };
  const main = set("", draw("discovery", 3, 3)),
    extra = set("-extra", draw("discovery", 6, 6));
  const diagnostic = set("-regression", [48116, 47611, 48012, 42812]);
  const known = comparison(main[0].concat(extra[0]), main[1].concat(extra[1]));
  assert.equal(known.matched.base.races, 371);
  assert.deepEqual([known.d1.starts, known.d1.loss.severe, known.d1.reversal.severe], [147, 8, 5]);
  const prior = panel(
    join(root, "original-focal"),
    [23342, 30974, 48116, 17598, 18536],
    original,
    "control",
  );
  const focal = prior.map((m) => ({
    room: m.room,
    finishes: [
      m,
      ...[0, 1].map((i) => main[i].concat(extra[i], diagnostic[i]).find((p) => p.room === m.room)),
    ].map((x) => x.races.map((r) => r.entrants.map((e) => e.finish))),
  }));
  archive(
    {
      known,
      discovery: comparison(...main),
      stress: comparison(...extra),
      diagnostic: comparison(...diagnostic, false),
      focal,
    },
    out,
  );
}
