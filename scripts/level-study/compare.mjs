// Compare completed host panels. Never pool rooms from different cohorts or timers.
// Keep complete exceptions alongside the raw evidence and a concise signed summary.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { classify, closePiers } from "./piers.mjs";

const [before, after, panel, destination] = process.argv.slice(2);
assert.ok(["common", "fresh"].includes(panel));
mkdirSync(destination);
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const json = (name, data) =>
  writeFileSync(join(destination, name), JSON.stringify(data, null, 2) + "\n", {
    flag: "wx",
  });
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const digest = (x) =>
  sha(
    JSON.stringify(x, (k, v) =>
      k === "intervals" || k === "startedMs" ? undefined : v,
    ),
  );
const cli = (...args) =>
  JSON.parse(
    execFileSync(process.execPath, ["scripts/level-analysis.mjs", ...args]),
  );
const sum = (x) => x.reduce((a, b) => a + b, 0);
const average = (x) => (x.length ? sum(x) / x.length : null);
const range = (values) => ({
  n: values.length,
  mean: average(values),
  min: values.length ? Math.min(...values) : null,
  max: values.length ? Math.max(...values) : null,
});
const seats = [0, 1, 2, 3, 4, 5];
const start = (r) => Math.min(...r.racers.map((p) => p.finish ?? Infinity));
const code = (p) =>
  JSON.stringify([p.waterTicks.map((t) => t > 0), p.route.map((e) => e[5])]);
const near = (r, at = start(r)) =>
  r.racers.filter((p) => p.finish !== null && p.finish <= at + 120);
const diverse = (r, at) => new Set(near(r, at).map(code)).size >= 2;
const keys = (p) => p.credits.at(-1)[1];
const count = (a, f) => a.filter(f).length;

// The same room-indexed draws as level-analysis.mjs. Never bootstrap individual seats.
function paired(a, b) {
  const delta = a.map((n, i) => (b[i] - n) / 12);
  let state = 0x3210dcba;
  const means = Array.from({ length: 2500 }, () =>
    average(
      delta.map(() => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return delta[Math.floor((state / 2 ** 32) * delta.length)];
      }),
    ),
  ).sort((x, y) => x - y);
  return {
    races: a.length * 12,
    before: sum(a),
    after: sum(b),
    delta: average(delta),
    lower: means[62],
    upper: means[2437],
    up: count(delta, (n) => n > 0),
    down: count(delta, (n) => n < 0),
  };
}

function load(dir, seconds, profiles) {
  const byRoom = profiles.map((profile) => {
    const rows = gunzipSync(
      readFileSync(join(dir, "levels", profile + ".jsonl.gz")),
    )
      .toString()
      .trim()
      .split("\n")
      .flatMap((line, block) => {
        const entry = JSON.parse(line);
        assert.equal(entry.block, block);
        assert.equal(entry.profile, profile);
        assert.equal(entry.arm, "base");
        verify(entry.rows, entry, seconds * 120);
        return entry.rows;
      });
    assert.equal(rows.length, 12);
    return rows;
  });
  return {
    byRoom,
    rows: byRoom.flat(),
    spatial: byRoom.map((rows) => sum(rows.map(closePiers))),
    replay: digest(byRoom),
  };
}

function metrics(rows) {
  const all = rows.flatMap((r) =>
    r.racers.map((p, seat) => {
      const c = p.climbs.find(
        (e) =>
          p.route[0] &&
          e.tick > p.route[0][0] &&
          e.before > 0 &&
          e.after === e.before - 1,
      );
      const side = classify(p, seat, r.geometry);
      return {
        p,
        seat,
        side,
        c,
        points: r.scores[seat],
        wpm: r.wpm[seat],
        maker: r.maker === seat,
      };
    }),
  );
  const classified = all.filter((e) => e.side);
  const finishers = all.filter((e) => e.p.finish !== null);
  const splits = {};
  for (const side of ["left", "right"]) {
    const group = classified.filter((e) => e.side === side);
    splits[side] = {
      count: group.length,
      finishes: count(group, (e) => e.p.finish !== null),
      launchToLand: range(group.map((e) => e.c.landed.tick - e.c.tick)),
      afterRise: range(group.map((e) => e.c.landed.tick - e.c.cleared)),
    };
  }
  const jobs = (arr) => ({
    n: arr.length,
    finished: count(arr, (e) => e.p.finish !== null),
    points: sum(arr.map((e) => e.points)),
    left: count(arr, (e) => e.side === "left"),
    right: count(arr, (e) => e.side === "right"),
  });
  const families = Object.fromEntries(
    Object.entries(Object.groupBy(rows, (r) => r.profile % 6)).map(
      ([family, g]) => [
        family,
        {
          races: g.length,
          finished: sum(
            g.map((r) => count(r.racers, (p) => p.finish !== null)),
          ),
          maker: count(g, (r) => r.racers[r.maker].finish !== null),
          spatial: sum(g.map(closePiers)),
          coarse: count(g, (r) => diverse(r)),
        },
      ],
    ),
  );
  return {
    families,
    ...jobs(all),
    maker: jobs(all.filter((e) => e.maker)),
    seat: seats.map((i) => jobs(all.filter((e) => e.seat === i))),
    under30: jobs(all.filter((e) => e.wpm < 30)),
    ticks: range(finishers.map((e) => e.p.finish)),
    firstFunded: count(all, (e) => e.c),
    classified: classified.length,
    unclassified: all.length - classified.length,
    splits,
    tiedFirst: count(
      rows,
      (r) => count(r.racers, (p) => p.finish === start(r)) >= 2,
    ),
    tiedAnywhere: count(rows, (r) => {
      const t = r.racers.map((p) => p.finish).filter((t) => t !== null);
      return new Set(t).size < t.length;
    }),
    wiped: count(rows, (r) => !Number.isFinite(start(r))),
    coarse: count(rows, (r) => diverse(r)),
    refused: sum(rows.map((r) => count(r.draws, (d) => d.accepted === false))),
    pending: sum(
      rows.map((r) => count(r.draws, (d) => d.submitted === undefined)),
    ),
    summitShort: count(
      all,
      (e) => e.p.finish === null && e.p.roof && e.p.assists < 3,
    ),
  };
}

function exceptions(rows, next) {
  const out = {
    lost: [],
    gained: [],
    coarse: [],
    coarseGain: [],
    missingKeys: [],
    routeChanges: [],
    lostCheckpoint: [],
    earlierChanges: [],
    draftChanges: [],
    pointChanges: [],
    laterQualifyingCredit: [],
  };
  const splitCheck = {
    uniqueFirst: 0,
    unequalPair: 0,
    slowerFirst: 0,
    slowerAll: 0,
  };
  const bySeat = seats.map(() => ({
    earlier: 0,
    later: 0,
    beatsGained: 0,
    beatsLost: 0,
  }));
  // Losing a point can mean an opponent caught up even as this racer improved.
  // Audit each opponent separately, in the analyzer's slowest-to-fastest order.
  const bySpeed = seats.map(() => ({
    gains: 0,
    losses: 0,
    passes: 0,
    passedAtSameTime: 0,
    passedWhenFaster: 0,
    passedWhenSlower: 0,
  }));
  const saved = [],
    offsets = [];
  for (const [i, r] of rows.entries()) {
    const s = next[i];
    for (const k of [
      "profile",
      "room",
      "hash",
      "left",
      "right",
      "maker",
      "policies",
      "wpm",
      "geometry",
      "assigned",
    ])
      assert.deepEqual(s[k], r[k], k);
    const id = [r.profile, Math.floor(i / 6) % 2, r.maker];
    const at = r.racers.map((p) => p.finish),
      bt = s.racers.map((p) => p.finish);
    const order = seats.toSorted((a, b) => r.wpm[a] - r.wpm[b]);
    if (closePiers(s)) {
      const first = start(s);
      const side = s.racers.map((p, j) =>
        p.finish !== null && p.finish <= first + 120
          ? classify(p, j, s.geometry)
          : null,
      );
      if (count(bt, (t) => t === first) === 1) splitCheck.uniqueFirst++;
      if (
        side.some(
          (a, j) =>
            a === "left" &&
            side.some((b, k) => b === "right" && bt[j] !== bt[k]),
        )
      )
        splitCheck.unequalPair++;
      if (first > start(r)) splitCheck.slowerFirst++;
      if (bt.every((t, j) => (t ?? Infinity) > (at[j] ?? Infinity)))
        splitCheck.slowerAll++;
    }
    if (diverse(r) !== diverse(s)) {
      const unchanged = r.racers.every((p, j) => code(p) === code(s.racers[j]));
      const atOld = diverse(s, start(r));
      (diverse(r) ? out.coarse : out.coarseGain).push({
        id,
        unchanged,
        atOld,
        first: [start(r), start(s)],
        at,
        bt,
        routes: r.racers.map(code),
        nextRoutes: s.racers.map(code),
      });
    }
    if (digest(r.draws) !== digest(s.draws))
      out.draftChanges.push({ id, old: r.draws, new: s.draws });
    for (const [seat, p] of r.racers.entries()) {
      const q = s.racers[seat],
        k = [...id, seat],
        pair = [p.finish, q.finish];
      const status = bySeat[seat];
      if ((p.finish ?? Infinity) > (q.finish ?? Infinity)) status.earlier++;
      if ((p.finish ?? Infinity) < (q.finish ?? Infinity)) status.later++;
      const beats = (times) =>
        count(times, (t) => (t ?? Infinity) > (times[seat] ?? Infinity));
      const delta = beats(bt) - beats(at);
      if (delta > 0) status.beatsGained += delta;
      else status.beatsLost -= delta;
      const speed = bySpeed[order.indexOf(seat)];
      const t0 = p.finish ?? Infinity,
        t1 = q.finish ?? Infinity;
      if (t0 === Infinity && t1 < Infinity) speed.gains++;
      if (t0 < Infinity && t1 === Infinity) speed.losses++;
      for (const rival of seats) {
        const before = t0 < (at[rival] ?? Infinity);
        const after = t1 < (bt[rival] ?? Infinity);
        if (after && !before) speed.passes++;
        if (before && !after) {
          if (t0 === t1) speed.passedAtSameTime++;
          else if (t1 < t0) speed.passedWhenFaster++;
          else speed.passedWhenSlower++;
        }
      }
      if (p.finish !== null && q.finish === null) out.lost.push({ k, p, q });
      if (p.finish === null && q.finish !== null) out.gained.push({ k, p, q });
      if (p.finish !== null && q.finish !== null)
        saved.push(p.finish - q.finish);
      if (r.scores[seat] !== s.scores[seat])
        out.pointChanges.push({
          k,
          pair,
          points: [r.scores[seat], s.scores[seat]],
        });
      const missing = keys(p).filter((key) => !keys(q).includes(key));
      if (missing.length)
        out.missingKeys.push({
          k,
          pair,
          missing,
          credits: [p.credits, q.credits],
          used: [p.used, q.used],
          built: [p.built, q.built],
        });
      if (code(p) !== code(q))
        out.routeChanges.push({
          k,
          pair,
          route: [code(p), code(q)],
          timing: [p.route, q.route],
        });
      for (const field of [
        "farTick",
        "bankTick",
        "millTick",
        "chalkTick",
        "topTick",
      ])
        if (p[field] && !q[field]) out.lostCheckpoint.push({ k, pair, field });
      const first = (x) => x.credits.find((c) => c[1].length >= 3)?.[0];
      if (first(p) && (!first(q) || first(q) > first(p)))
        out.laterQualifyingCredit.push({
          k,
          pair,
          at: [first(p), first(q)],
          credits: [p.credits, q.credits],
        });
      for (const field of ["farTick", "bankTick", "millTick", "waterTicks"])
        if (JSON.stringify(p[field]) !== JSON.stringify(q[field]))
          out.earlierChanges.push({ k, field, old: p[field], new: q[field] });
      if (p.roof && q.roof) offsets.push(p.roof.tick - q.roof.tick);
    }
  }
  return {
    out,
    details: {
      splitCheck,
      bySeat,
      bySpeed,
      savedTicks: range(saved),
      roofTicksSaved: range(offsets),
      faster: count(saved, (x) => x > 0),
      slower: count(saved, (x) => x < 0),
      same: count(saved, (x) => x === 0),
      coarseRestoredAtOldFirst: count(out.coarse, (x) => x.atOld),
      coarseIdenticalRoutes: count(out.coarse, (x) => x.unchanged),
      lostQualifyingCredit: count(out.laterQualifyingCredit, (x) => !x.at[1]),
      delayedQualifyingCredit: range(
        out.laterQualifyingCredit
          .filter((x) => x.at[1])
          .map((x) => x.at[1] - x.at[0]),
      ),
      lostSuccessfulRoute: count(out.routeChanges, (x) => x.pair[0] !== null),
      ...Object.fromEntries(
        Object.entries(out).map(([key, entries]) => [key, entries.length]),
      ),
    },
  };
}

for (const seconds of [45, 120]) {
  const dirs = [before, after].map((dir) => join(dir, panel + "-" + seconds));
  const [a, b] = dirs.map((dir) => read(join(dir, "manifest.json")));
  assert.equal(a.seconds, seconds);
  assert.equal(a.offset, b.offset);
  assert.equal(a.scope, b.scope);
  const scripts = ["piers", "instrument", "analysis", "ascent"];
  if (a.scope) scripts.push("approach", "panels");
  for (const name of scripts) {
    if (a.scripts[name] === b.scripts[name]) continue;
    // The first Windows capture has one extra CR on the final newline.
    // Reproduce both digests from the exact same observer before allowing it.
    assert.equal(name, "instrument");
    const lf = readFileSync(
      new URL("./instrument.mjs", import.meta.url),
      "utf8",
    ).replaceAll("\r\n", "\n");
    assert(lf.endsWith("\n"));
    assert.deepEqual(
      [a.scripts[name], b.scripts[name]].sort(),
      [sha(lf), sha(lf.slice(0, -1) + "\r\n")].sort(),
    );
  }
  assert.deepEqual(a.profiles, b.profiles);
  assert.deepEqual(
    a.profiles,
    cli("panel", String(a.offset), seconds === 45 ? "96" : "12"),
  );
  const profiles = [...a.profiles].sort((a, b) => a - b);
  assert.equal(a.profiles.length, seconds === 45 ? 96 : 12);
  assert.equal(
    profiles.length,
    new Set(profiles.map((p) => Math.floor(p / 6))).size,
  );
  const original = cli("compare", ...dirs);
  const [old, now] = dirs.map((dir) => load(dir, seconds, profiles));
  const spatial = paired(old.spatial, now.spatial);
  const { out, details } = exceptions(old.rows, now.rows);
  const [base, current] = [old, now].map((s) => metrics(s.rows));
  const bytes = gzipSync(
    JSON.stringify({ profiles, rooms: [old.spatial, now.spatial], ...out }),
  );
  writeFileSync(join(destination, seconds + "-exceptions.json.gz"), bytes, {
    flag: "wx",
  });
  const result = {
    panel,
    seconds,
    offset: a.offset,
    original,
    spatial,
    base,
    current,
    details,
    replays: [old.replay, now.replay],
    exceptions: sha(bytes),
  };
  json(seconds + "-comparison.json", result);
  console.log(panel, seconds, { spatial, details, replay: now.replay });
}
