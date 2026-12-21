// Recompute decisions from raw ticks and launches without using the runner's scoring or analytics.
import assert from "node:assert/strict";

const seats = [0, 1, 2, 3, 4, 5];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const firstKit = (p) => p.route[0]?.[5];
const eligible = new Set([
  "fan",
  "flap",
  "line",
  "thrust",
  "lift",
  "step",
  "spring",
  "bounce",
  "vault",
]);

function entries(rows) {
  return rows.map(({ racers, policies, assigned }) => {
    const times = racers.map((p) => p.finish ?? Infinity);
    return racers.map((p, i) => ({
      ...p,
      seat: i,
      policy: policies[i],
      assigned: assigned?.[i],
      first: p.finish === Math.min(...times),
      beats: times.filter((t) => t > times[i]).length,
    }));
  });
}

function openingLeader(rows) {
  const field = seats.map((i) => rows.map((r) => r.find((p) => p.policy === i)));
  const beats = field.map((g) => sum(g.map((p) => p.beats)));
  return field.findIndex(
    (group, i) =>
      group.filter((p) => p.finish !== null).length >= 8 &&
      group.filter((p) => p.first).length >= 6 &&
      field.every(
        (rival, j) =>
          i === j ||
          (beats[i] - beats[j] >= 12 &&
            group.filter((p, r) => (p.finish ?? Infinity) < (rival[r].finish ?? Infinity)).length >=
              7),
      ),
  );
}

function ascentLeader(rows) {
  const candidates = [];
  for (const kit of eligible) {
    const uses = rows.flat().filter((p) => firstKit(p) === kit);
    if (!uses.length) continue;
    const wins = rows.filter((r) => r.some((p) => firstKit(p) === kit && p.first)).length;
    const beats = sum(uses.map((p) => p.beats)) / uses.length;
    if (wins >= 7 && beats >= 3.5) candidates.push({ kit, beats, wins });
  }
  candidates.sort((a, b) => b.wins - a.wins || b.beats - a.beats || a.kit.localeCompare(b.kit));
  return candidates[0]?.kit ?? null;
}

function openingTests(races, leader, manifest) {
  const widthSign = [0, 1, 5].includes(leader) ? 1 : -1;
  const lengths = manifest.openings.map((s) => s.length);
  const lengthSign = lengths[leader] * 6 < sum(lengths) ? 1 : -1;
  function paired(a, b, sign, key) {
    function weighted(rows, field) {
      return sum(
        rows
          .flat()
          .map((p) => (p.policy === leader ? 5 : -1) * (p[field] ?? manifest.seconds * 120)),
      );
    }
    const delta = (field) => sign * (weighted(races[a], field) - weighted(races[b], field));
    return delta("beats") >= 30 && delta(key) < 0;
  }
  return {
    h1: paired("wide", "narrow", widthSign, "bankTick"),
    h2: ["short", "long"].every((k) => paired("base", k, lengthSign, "farTick")),
  };
}

function pairEffects({ base, quick, slow }) {
  let pairs = 0,
    delay = 0,
    gaps = 0;
  for (const [i, row] of base.entries()) {
    const selected = row
      .filter((p) => p.millTick)
      .sort((a, b) => a.millTick - b.millTick || a.policy - b.policy)
      .slice(0, 2);
    const [q, s] = [quick, slow].map((arm) => selected.map((p) => arm[i][p.seat]));
    if (
      selected.length < 2 ||
      [...q, ...s].some((p) => !p.chalkTick || !p.millTick || !p.route.length)
    )
      continue;
    const wait = (players) => sum(players.map((p) => Math.max(0, p.chalkTick - p.millTick)));
    const gap = ([a, b]) => Math.abs(a.route[0][0] - b.route[0][0]);
    pairs++;
    delay += wait(s) - wait(q);
    gaps += gap(s) - gap(q);
  }
  return { pairs, delay, gaps };
}

function ascentTests(races, kit, verdict) {
  const { pairs, delay, gaps } = pairEffects(races);
  assert.deepEqual(
    [pairs, delay, gaps],
    [verdict.timing.pairs, verdict.timing.waitChange, verdict.timing.gapChange],
  );
  const chosen = races.base.flat().map((p) => firstKit(p) === kit);
  function contrast(arm, reassign = false) {
    const all = races[arm].flat();
    const marked = (p, i) => (reassign ? p.assigned === kit : chosen[i]);
    const leaders = all.filter(marked);
    const others = all.filter((p, i) => !marked(p, i));
    const n = leaders.length,
      m = others.length;
    const margin = sum(leaders.map((p) => p.beats)) * m - sum(others.map((p) => p.beats)) * n;
    const used = leaders.filter((p) => firstKit(p) === kit).length;
    const recorded = verdict.comparisons[arm];
    assert.deepEqual(
      [n, used, margin, n * m],
      [recorded.n, recorded.uses, recorded.numerator, recorded.denominator],
    );
    return { margin, used, n, size: n * m };
  }
  const base = contrast("base");
  const h3 = pairs >= 8 && delay > 0 && gaps <= -30 * pairs;
  const slow = contrast("slow"),
    quick = contrast("quick"),
    foot = contrast("foot");
  contrast("early");
  const h4 =
    h3 &&
    2 * (slow.margin - quick.margin) >= base.size &&
    2 * (base.margin - foot.margin) >= base.size;
  const h5 = ["cross1", "cross2"]
    .map((k) => contrast(k, true))
    .every((c) => c.n === 12 && c.used >= 8 && 2 * c.margin >= c.size);
  const gain = (fn) => sum(races.foot.map(fn)) - sum(races.early.map(fn));
  const h6 =
    gain((row) => row.filter((p) => p.finish !== null).length) > 0 &&
    gain((row) => row.filter((p) => p.chalkTick).length) > 0 &&
    gain((row, i) => Number(row[i % 6].finish !== null)) >= 0;
  return { h3, h4, h5, h6 };
}

export function audit(arms, log, manifest) {
  const races = Object.fromEntries(
    Object.entries(arms).map(([name, rows]) => [name, entries(rows)]),
  );
  const leader = openingLeader(races.base);
  const ascent = ascentLeader(races.base);
  const tests = {};
  assert.equal(leader, log.at(-1).leader);
  const completed = log.find((e) => e.type === "verdict");
  const ascentDone = log.find((e) => e.type === "ascent-verdict");
  if (!manifest.args.baseline) {
    assert.equal(completed?.leader ?? -1, leader);
    assert.equal(ascentDone?.mechanic ?? null, ascent);
    if (leader !== -1) Object.assign(tests, openingTests(races, leader, manifest));
    if (ascent) Object.assign(tests, ascentTests(races, ascent, ascentDone));
    for (const [k, held] of Object.entries(tests)) {
      assert.equal(
        completed?.[k] ?? ascentDone?.[k],
        held,
        `Verdict disagreement on profile ${log[0].profile} ${k}`,
      );
    }
  }
  return { opening: manifest.openings[leader] ?? null, ascent, tests };
}
