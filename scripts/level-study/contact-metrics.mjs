// Six active seats compete in each race. Tactic comparisons always use the
// pre-treatment assignments, including misses and unexecuted intentions.
import assert from "node:assert/strict";
import { schedule } from "./instrument.mjs";
import { verify } from "./analysis.mjs";
export const names = ["stock", "seek", "fallback"];
export const conditions = ["center", "clear", "rotate1", "rotate2", "remote"];

const decode = (h) => JSON.parse(decodeURIComponent(h.split("#race=6.")[1]));
export function verifyContact(rows, task, base, deadline) {
  verify(rows, task, deadline);
  const { profile, block, site, mixed, shift = 0 } = task;
  for (const r of rows) {
    const hash = decode(r.hash);
    assert.equal(hash[0], profile);
    if (base) {
      assert.deepEqual(r.wpm, base.wpm);
      const expected = decode(base.hash);
      if (site) {
        expected[2].push(["fixed stone", site.stone, 285]);
        if (site.umbrella) expected[2].push(["umbrella", site.umbrella, 293]);
        if (site.bag) expected[2].push(["climbing chalk", site.bag, site.y ?? 305]);
      }
      assert.deepEqual(hash, expected);
    }
    const assigned = schedule[6 * block + r.maker].map((i) => (mixed ? (i + shift) % 3 : 0));
    assert.deepEqual(r.approach, assigned);
    for (const [seat, p] of r.racers.entries()) {
      const policy = r.approach[seat];
      if (!policy) assert.ok(!p.seek);
      if (p.fallback) assert.equal(policy, 2);
      if (policy === 2) assert.equal(p.seek, p.fallback);
      assert.equal(p.touch?.[0], p.chalkTick);
      if (p.touch) {
        assert.equal(p.touch[6], 6);
        assert.equal(p.touch[7], 0);
        assert.ok(p.firstBag && p.firstBag[0] <= p.chalkTick);
      }
      if (p.chalk) assert.ok(p.chalkTick && p.touch);
      if (p.route.length) assert.equal(p.launch[0], p.route[0][0]);
      if (site?.bag) assert.deepEqual(p.firstBag.slice(0, 4), [1, site.bag, site.y ?? 305, null]);
    }
  }
}

const empty = (name) => ({
  name,
  n: 0,
  finishes: 0,
  first: 0,
  outright: 0,
  beats: 0,
  makers: 0,
  makerFinishes: 0,
  contacts: 0,
  seeks: 0,
  fallbacks: 0,
  lineFirst: 0,
  launches: 0,
  earlyLaunches: 0,
  launchedWithContact: 0,
  contactNoLaunch: 0,
  uses: 0,
  firstChalk: 0,
  usedOpening: 0,
  block: [0, 0],
  rounds: [],
  seats: Array(6).fill(0),
  openings: Array(6).fill(0),
  contactTicks: 0,
  firstLaunchTicks: 0,
  cappedTicks: 0,
  points: 0,
  seekTicks: 0,
});
export function contactStats(rows, deadline, openings) {
  const tactics = names.map(empty);
  const summary = {
    tactics,
    arrivals: [],
    builderClaims: 0,
    failedChalk: 0,
    allMiss: 0,
    allContact: 0,
    allFinish: 0,
    sharedTick: 0,
    rejected: 0,
    pending: 0,
    contacts: 0,
    finishes: 0,
    makerFinishes: 0,
  };
  assert.equal(rows.length, 12);
  for (const [j, r] of rows.entries()) {
    const times = r.racers.map((p) => p.finish ?? Infinity),
      first = Math.min(...times);
    const winners = times.filter((t) => t === first).length;
    const finished = times.filter(Number.isFinite).length;
    const touches = r.racers.filter((p) => p.touch).map((p) => p.touch[0]);
    const bag = r.racers.find((p) => p.firstBag)?.firstBag;
    summary.arrivals.push(bag ? [bag[0], bag[1], bag[2], bag[3], bag[6]] : null);
    summary.builderClaims += r.draws.filter(
      (d) => d.phrase === "climbing chalk" && d.accepted,
    ).length;
    summary.failedChalk += r.draws.filter(
      (d) => d.phrase === "climbing chalk" && d.accepted === false,
    ).length;
    summary.rejected += r.draws.filter((d) => d.accepted === false).length;
    summary.pending += r.draws.filter((d) => d.submitted === undefined).length;
    summary.allMiss += Number(!finished);
    summary.allFinish += Number(finished === 6);
    summary.allContact += Number(touches.length === 6);
    summary.sharedTick += Number(new Set(touches).size < touches.length);
    summary.contacts += touches.length;
    summary.finishes += finished;
    summary.makerFinishes += Number(Number.isFinite(times[r.maker]));
    for (const t of tactics) t.rounds.push(0);
    for (const [i, p] of r.racers.entries()) {
      const t = tactics[r.approach[i]];
      const beats = times.filter((v) => v > times[i]).length;
      t.n++;
      t.seats[i]++;
      t.openings[r.policies[i]]++;
      t.beats += beats;
      t.block[Math.floor(j / 6)] += beats;
      t.rounds[j] += beats;
      t.points += r.scores[i];
      if (i === r.maker) {
        t.makers++;
        if (p.finish !== null) t.makerFinishes++;
      }
      if (p.finish !== null) {
        t.finishes++;
        if (p.finish === first) {
          t.first++;
          if (winners === 1) t.outright++;
        }
      }
      if (p.touch) t.contacts++;
      if (p.seek) t.seeks++;
      if (p.fallback) t.fallbacks++;
      t.seekTicks += p.seeking ?? 0;
      if (p.launch) {
        t.launches++;
        if (!p.touch || p.touch[0] > p.launch[0]) t.earlyLaunches++;
        else t.launchedWithContact++;
        if (p.route[0][5] === "line") t.lineFirst++;
        if (p.route[0][5] === "chalk") t.firstChalk++;
      } else if (p.touch) t.contactNoLaunch++;
      if (p.chalk) t.uses++;
      if (p.used.includes(openings[r.policies[i]])) t.usedOpening++;
      t.contactTicks += p.chalkTick ?? deadline;
      t.firstLaunchTicks += p.launch?.[0] ?? deadline;
      t.cappedTicks += p.finish ?? deadline;
    }
  }
  for (const t of tactics)
    if (t.n === 24) {
      assert.equal(t.makers, 4);
      assert.deepEqual(t.seats, Array(6).fill(4));
      assert.deepEqual(t.openings, Array(6).fill(4));
    }
  return summary;
}

function difference(stat, leader, rival) {
  const a = stat.tactics[leader],
    b = stat.tactics[rival];
  return {
    beats: a.beats - b.beats,
    contacts: a.contacts - b.contacts,
    finishes: a.finishes - b.finishes,
    block: a.block.map((v, i) => v - b.block[i]),
    ahead: a.rounds.filter((v, i) => v > b.rounds[i]).length,
  };
}
export function leaders(stat) {
  const pairs = [];
  for (const [i, t] of stat.tactics.entries())
    for (const [j, q] of stat.tactics.entries()) {
      if (i === j || t.n !== 24 || q.n !== 24) continue;
      const d = difference(stat, i, j);
      if (t.finishes >= 16 && d.beats >= 24 && d.ahead >= 7 && d.block.every((n) => n > 0))
        pairs.push({ leader: i, rival: j, margin: d });
    }
  return pairs;
}

export function plan(pairs, site) {
  return {
    pairs,
    tests: conditions,
    hypothesis: pairs.map(
      ({ leader, rival }) =>
        names[leader] +
        " beats " +
        names[rival] +
        " because getting to the shared chalk before committing to the climb matters on this approach.",
    ),
    h1:
      "If displacement explains the advantage, " +
      (site.umbrella ? "moving the umbrella away" : "centering the bag at ground level") +
      " removes at least 12 net beats and four net contacts from the frozen margin.",
    h2: "Parking the obstacle beyond the approach retains at least 12 net beats and four net contacts.",
    h3: "Both cyclic reassignments separately retain at least 12 net beats and four net contacts. Together they test every seat, opening and maker combination on all three tactics.",
    h4:
      "Compared with the center control, " +
      (site.umbrella
        ? "positioning the umbrella near the launch site"
        : "placing the bag beyond the obstacle") +
      " adds at least 12 net beats and four net contacts.",
    units:
      "24 assignments per tactic. Thresholds are half a strict beat and one sixth of one contact per assignment. Neither physical exposure nor wins are inferred from word claims.",
  };
}
export function conclude(stats, pairs) {
  return pairs.map(({ leader, rival }) => {
    const effects = Object.fromEntries(
      ["trial", ...conditions].map((k) => [k, difference(stats[k], leader, rival)]),
    );
    const pass = (a, b = { beats: 0, contacts: 0 }) =>
      a.beats - b.beats >= 12 && a.contacts - b.contacts >= 4;
    const { trial, center, clear, rotate1, rotate2, remote } = effects;
    const holds = {
      h1: pass(trial, center),
      h2: pass(clear),
      h3: pass(rotate1) && pass(rotate2),
      h4: pass(remote, center),
    };
    const support = Object.values(holds).every(Boolean);
    return {
      leader,
      rival,
      effects,
      holds,
      support,
      note:
        names[leader] +
        " over " +
        names[rival] +
        ": " +
        (support
          ? "all four contact predictions held"
          : "joint prediction failed on " +
            Object.keys(holds)
              .filter((k) => !holds[k])
              .join(", ")) +
        ". Trial margins were " +
        trial.beats +
        " beats and " +
        trial.contacts +
        " contacts. Center margins were " +
        center.beats +
        " and " +
        center.contacts +
        ". These contrasts concern this layout and scripted field only.",
    };
  });
}
