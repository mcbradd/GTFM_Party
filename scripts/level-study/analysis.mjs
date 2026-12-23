import assert from "node:assert/strict";
import { openings } from "./instrument.mjs";

export const arms = {
  base: {},
  narrow: { width: 610 },
  wide: { width: 790 },
  short: { keys: 6 },
  long: { keys: 11 },
};

export function verify(rows, { profile, block, width }, deadline) {
  assert.equal(rows.length, 6);
  const totals = Array(6).fill(0);
  for (const [maker, r] of rows.entries()) {
    assert.equal(r.maker, maker);
    assert.equal(r.profile, profile);
    assert.equal(r.room, Math.floor(profile / 6));
    assert.equal(r.hash, rows[0].hash);
    assert.deepEqual(r.wpm, rows[0].wpm);
    assert.equal(r.right - r.left, width ?? 610 + ((profile * 137 + r.room) % 7) * 30);
    assert.ok(r.ticks <= deadline);
    assert.equal(r.racers.length, 6);
    for (const [seat, p] of r.racers.entries()) {
      const policy = block ? (13 - seat - maker) % 6 : (seat + maker) % 6;
      assert.equal(r.policies[seat], policy);
      assert.ok(
        p.finish === null
          ? r.ticks === deadline
          : Number.isInteger(p.finish) && p.finish > 0 && p.finish <= r.ticks && p.assists >= 3,
      );
      const beats =
        p.finish === null
          ? 0
          : r.racers.filter((other) => p.finish < (other.finish ?? Infinity)).length;
      const score = beats + (seat === maker ? (p.finish === null ? -5 : 1) : 0);
      assert.equal(r.scores[seat], score);
      totals[seat] += score;
      assert.equal(r.totals[seat], totals[seat]);
      assert.equal(p.built.length, r.draws.filter((d) => d.seat === seat && d.accepted).length);
    }
    for (const d of r.draws) {
      assert.ok(d.tick % 6 === 0 && d.due > d.tick);
      if (d.submitted !== undefined) assert.equal(d.submitted, Math.ceil(d.due / 6) * 6);
    }
  }
}

export function observe(rows, deadline) {
  assert.equal(rows.length, 12);
  return openings.map((opening, policy) => {
    const stat = {
      opening,
      finishes: 0,
      first: 0,
      outright: 0,
      beats: 0,
      vs: Array(6).fill(0),
      accepted: 0,
      used: 0,
      far: 0,
      bank: 0,
      typing: 0,
      finish: 0,
      makers: 0,
      makerFinishes: 0,
      seats: Array(6).fill(0),
    };
    for (const r of rows) {
      const seat = r.policies.indexOf(policy);
      const p = r.racers[seat];
      stat.seats[seat]++;
      if (seat === r.maker) {
        stat.makers++;
        if (p.finish !== null) stat.makerFinishes++;
      }
      if (p.built[0] === opening) stat.accepted++;
      if (p.used.includes(opening)) stat.used++;
      stat.far += p.farTick ?? deadline;
      stat.bank += p.bankTick ?? deadline;
      stat.typing += p.typing;
      stat.finish += p.finish ?? deadline;
      if (p.finish === null) continue;
      stat.finishes++;
      const times = r.racers.map((other) => other.finish ?? Infinity);
      if (p.finish === Math.min(...times)) {
        stat.first++;
        if (times.filter((t) => t === p.finish).length === 1) stat.outright++;
      }
      times.forEach((time, other) => {
        if (time > p.finish) {
          stat.beats++;
          stat.vs[r.policies[other]]++;
        }
      });
    }
    assert.equal(stat.makers, 2);
    assert.deepEqual(stat.seats, [2, 2, 2, 2, 2, 2]);
    return stat;
  });
}

export function dominant(stats) {
  return stats.findIndex(
    (s, i) =>
      s.finishes >= 8 &&
      s.first >= 6 &&
      stats.every((r, j) => i === j || (s.beats - r.beats >= 12 && s.vs[j] >= 7)),
  );
}

export function predict(leader) {
  const water = [0, 1, 5].includes(leader);
  const short = openings[leader].length * 6 < openings.join("").length;
  const name = openings[leader];
  return {
    leader,
    name,
    h1: `${name} gains its lead from the mix of water and dry ground. Its lead should be larger with a ${water ? "790-unit" : "610-unit"} second channel.`,
    h2: short
      ? `${name} saves typing time. The lead should shrink when all opening drafts have the same length.`
      : `${name} wins despite its opening typing cost. Its lead should grow when the longer draft penalty is removed.`,
    widthDirection: water ? 1 : -1,
    costDirection: short ? 1 : -1,
    tests: ["narrow", "wide", "short", "long"],
    criteria:
      "W minus mean of five fixed rivals. H1 requires signed (wide minus narrow) lead change of at least 0.5 strict beats and earlier relative bank arrival. H2 requires signed (base minus each common opening length) lead change of at least 0.5 strict beats and earlier relative first crossing at both lengths. Missing ticks capped at deadline. Applies only to these paired simulations.",
  };
}

export function verdict(results, { leader, widthDirection, costDirection }) {
  function contrast(a, b, sign, metric) {
    function relative(key, field) {
      const s = results[key];
      return 6 * s[leader][field] - s.reduce((t, p) => t + p[field], 0);
    }
    const diff = (key) => sign * (relative(a, key) - relative(b, key));
    const beats = diff("beats");
    const ticks = diff(metric);
    return { signedBeats: beats / 60, signedTicks: ticks / 60, meets: beats >= 30 && ticks < 0 };
  }
  const channel = contrast("wide", "narrow", widthDirection, "bank");
  const short = contrast("base", "short", costDirection, "far");
  const long = contrast("base", "long", costDirection, "far");
  const h1 = channel.meets,
    h2 = short.meets && long.meets;
  return {
    leader,
    h1,
    h2,
    channel,
    short,
    long,
    note: `The width prediction ${h1 ? "held" : "failed"} (${channel.signedBeats.toFixed(2)} beats, ${channel.signedTicks.toFixed(1)} ticks). The opening cost prediction ${h2 ? "held" : "failed"} (${short.signedBeats.toFixed(2)} and ${long.signedBeats.toFixed(2)} beats). Exposure was ${results.base[leader].used}/12 credited openings at baseline. Effects include reactions of the other five racers.`,
  };
}
