// #3. Rebuild the Initial 02 evidence from pure Demo room logs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

// Fingerprint the archives.

import { createHash } from "node:crypto";

// Validate the records.

import assert from "node:assert/strict";
import { classify } from "./level-study/piers.mjs";

// Load the exclusion list after the pier classifier.

import { draw } from "./level-analysis-demo-draw.mjs";

const hash = (b) => createHash("sha256").update(b).digest("hex");
const count = (a, f) => a.filter(f).length;
const sum = (a, f = (x) => x) => a.reduce((s, x) => s + f(x), 0);
const avg = (a, f = (x) => x) => (a.length ? sum(a, f) / a.length : null);
const by = (a, key, f) =>
  Object.fromEntries(Object.entries(Object.groupBy(a, key)).map(([k, v]) => [k, f(v)]));
const frac = (v, a) =>
  Number.isFinite(v) && v === Math.min(...a.map((y) => y ?? Infinity))
    ? 1 / count(a, (x) => x === v)
    : 0;
const sides = (ps, c, threshold) =>
  new Set(
    ps
      .filter((p) => p.finish && p.finish <= threshold)
      .map((p) => p[c])
      .filter((v) => v != null),
  ).size === 2;
const roundKey = (r) => r.room * 6 + r.turn - 1;
const dataOf = (p) => p.finish ?? 14400;

export function collectInlet(dir, rooms, arm, reference = null) {
  const bytes = (f) => readFileSync(join(dir, f)),
    meta = JSON.parse(bytes("manifest.json"));
  const events = bytes("events.jsonl"),
    journal = events
      .toString()
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s));
  assert(journal.at(-1).complete);
  assert.deepEqual(
    meta.rooms.toSorted((a, b) => a - b),
    rooms.toSorted((a, b) => a - b),
  );
  const rows = [],
    receipts = [];
  for (const [idx, room] of rooms.entries()) {
    const raw = bytes(room + ".json.gz"),
      event = journal.find((e) => e.room === room),
      digest = hash(raw);
    const data = JSON.parse(gunzipSync(raw)),
      totals = Array(6).fill(0);
    assert.equal(event.sha256, digest);
    assert.equal(event.races, data.rows.length);
    assert.equal(data.room, room);
    assert.equal(data.arm, meta.arm);
    assert(data.rows.length === 6 || data.rows.at(-1).censored);
    receipts.push({ room, digest, rounds: event.races });
    for (const [j, r] of data.rows.entries()) {
      const { geometry: g, racers: ps } = r;
      assert.equal(r.maker, j);
      assert.equal(r.room, room);
      assert.equal(r.profile, room * 6 + j);
      assert.deepEqual(r.wpm, data.rows[0].wpm);
      assert.equal(ps.length, 6);
      const cap = { cap1: 1, cap4: 4, cap8: 8, cap12: 12, lip12: 12 }[arm] ?? 0;
      assert.equal(r.shore.near, 340);
      assert.equal(r.shore.far, 660);
      assert.equal(r.shore.walkEnd ?? 340, 340 + cap);
      assert.equal(
        JSON.parse(decodeURIComponent(r.hash.split(".").slice(1).join(".")))[0],
        r.profile,
      );
      // Check every unaffected field against the matched automatic map.
      const map = structuredClone(g),
        old = reference?.get(r.profile);
      const spawn = Number(arm.match(/^start(\d+)$/)?.[1] ?? 135);
      const style = arm === "freight" && [0, 4, 5].includes(j) ? "wide16" : arm;
      const rock = style.match(/^(sill|wide)(16|32)$/);
      assert.deepEqual(map.start, { x: spawn, y: 294 });
      if (rock) {
        const x = rock[1] === "wide" ? 280 : 290;
        assert.deepEqual(map.path.solids.pop(), {
          kind: "rock",
          attachmentPoint: "Single",
          rigidity: 10,
          x,
          width: 340 - x,
          y: 320 - Number(rock[2]),
          bottom: 320,
        });
      }
      if (cap)
        assert.deepEqual(map.path.solids.pop(), {
          kind: "rock",
          attachmentPoint: "Single",
          rigidity: 10,
          x: 340,
          width: cap,
          y: arm === "lip12" ? 310 : 320,
          bottom: 344,
        });
      map.start.x = 135;
      const fingerprint = hash(JSON.stringify([r.hash, r.wpm, map]));
      if (old) assert.equal(fingerprint, old.fingerprint);
      const ticks = ps.map((p) => p.finish),
        times = ticks.filter(Number.isFinite).sort((a, b) => a - b);
      assert.equal(r.censored, times.length !== 6);
      if (r.censored) {
        assert.equal(r.ticks, meta.censor);
        assert.equal(j, data.rows.length - 1);
        assert.equal(r.scores, null);
        assert.equal(r.totals, null);
      }
      const first = times[0],
        arrivals = ps.map((p) => p.farTick);
      const entries = ps.map((p, i) => {
        assert.equal(p.credits[0][4], spawn);
        assert.equal(
          p.built.length,
          count(r.draws, (d) => d.seat === i && d.accepted),
        );
        assert.equal(p.nearTick, p.arrival?.[0]);
        if (p.finish) assert(p.finish > 0 && p.finish <= r.ticks && p.assists >= 3 && p.farTick);
        if (!r.censored) {
          const score = count(ticks, (t) => t > p.finish) + Number(i === j);
          totals[i] += score;
          assert.equal(r.scores[i], score);
        }
        const tool = p.supports?.find(([, o, t]) => o != null && t <= (p.farTick ?? Infinity));
        const water = p.waterTicks[0],
          built = !!tool;
        const path = !p.farTick
          ? "blocked"
          : built
            ? "support"
            : water === 0
              ? "dry"
              : water <= 36
                ? "brief"
                : "long";
        return {
          seat: i + 1,
          wpm: r.wpm[i],
          maker: i === j,
          arrival: p.arrival?.slice(0, 4),
          walkOff: p.walkOff?.slice(0, 4),
          bankUse: p.bankUse,
          far: p.farTick,
          path,
          built,
          borrowed: built && tool[1] !== i,
          tool,
          water,
          lead: frac(p.farTick, arrivals),
          win: frac(p.finish, ticks),
          score: r.scores?.[i],
          mill: p.millTick,
          roof: p.roof?.tick,
          third: p.third,
          side: classify(p, i, g),
          launch: p.route[0]?.[5],
          credits: p.assists,
          finish: p.finish,
          at: p.at ?? undefined,
        };
      });
      if (!r.censored) assert.deepEqual(r.totals, totals);
      const spans = r.draws
        .filter(
          (d) => d.placed?.fixed && d.placed.w >= 320 && d.placed.x < 660 && d.placed.y >= 255,
        )
        .map((d) => ({
          name: d.placed.name,
          owner: d.seat + 1,
          tick: d.submitted,
          edge: d.placed.x - d.placed.w / 2,
          top: d.placed.y - d.placed.h / 2,
          pressure: d.pressure,
        }));
      rows.push({
        room,
        turn: j + 1,
        block: Math.floor(idx / 7),
        fingerprint,
        entries,
        spans,
        first,
        last: times[5],
        tied: count(times, (v) => v === first) > 1,
        gap: times[1] - first,
        spread: times[5] - first,
        censored: r.censored,
        rejected: count(r.draws, (d) => d.accepted === false),
        pending: count(r.draws, (d) => !d.submitted),
        close: sides(entries, "built", first + 120),
        piers: sides(entries, "side", first + 120),
      });
    }
  }
  return {
    source: meta.src,
    revision: meta.revision,
    arm,
    manifest: hash(bytes("manifest.json")),
    events: hash(events),
    receipts,
    rows,
  };
}
function starts(a) {
  return {
    n: a.length,
    far: count(a, (p) => p.far),
    leads: sum(a, (p) => p.lead),
    wins: sum(a, (p) => p.win),
    finish: count(a, (p) => p.finish),
    water: avg(a, (p) => p.water),
    pass: avg(a, (p) => p.far ?? 14400),
    time: avg(a, dataOf),
    score: avg(
      a.filter((p) => p.score != null),
      (p) => p.score,
    ),
  };
}
function rounds(a) {
  const ps = a.flatMap((r) => r.entries);
  return {
    rounds: a.length,
    full: count(a, (r) => !r.censored),
    close: count(a, (r) => r.close),
    piers: count(a, (r) => r.piers),
    spans: sum(a, (r) => r.spans.length),
    mixed: count(a, (r) => sides(r.entries, "built", Infinity)),
    onFooting: count(ps, (p) => p.bankUse?.some((u) => u[3])),
    footingCredits: count(ps, (p) => p.bankUse?.some((u) => u[3] && u[6] > u[5])),
    tied: count(a, (r) => r.tied),
    first: avg(a, (r) => r.first ?? 14400),
    last: avg(a, (r) => r.last ?? 14400),
    gap: avg(
      a.filter((r) => r.gap != null && !isNaN(r.gap)),
      (r) => r.gap,
    ),
    spread: avg(
      a.filter((r) => r.last),
      (r) => r.spread,
    ),
    rejected: sum(a, (r) => r.rejected),
    pending: sum(a, (r) => r.pending),
    all: starts(ps),
    maker: starts(ps.filter((p) => p.maker)),
    slow: starts(ps.filter((p) => p.wpm < 30)),
    supported: starts(ps.filter((p) => p.built)),
    borrowed: starts(ps.filter((p) => p.borrowed)),
    wet: count(ps, (p) => p.water > 0),
  };
}
function summarize(a) {
  const ps = a.flatMap((r) => r.entries);
  return {
    ...rounds(a),
    byPath: by(ps, (p) => p.path, starts),
    bySeat: by(ps, (p) => p.seat, starts),
    byTurn: by(a, (r) => r.turn, rounds),
    byBlock: by(
      a,
      (r) => r.block,
      (x) =>
        by(
          x.flatMap((r) => r.entries),
          (p) => p.path,
          starts,
        ),
    ),
    shortWater: [24, 30, 36, 48, 60].map((c) => ({
      through: c,
      ...starts(ps.filter((p) => !p.built && p.water > 0 && p.water <= c)),
    })),
    stops: a
      .filter((r) => r.censored)
      .map((r) => [
        r.room,
        r.turn,
        r.entries.filter((p) => !p.finish).map((p) => [p.seat, p.far ?? null, p.credits, p.at]),
      ]),
  };
}
export function pairedInlet(a, b) {
  const ref = new Map(a.map((r) => [roundKey(r), r]));
  const both = b.filter((r) => ref.has(roundKey(r)));
  const before = both.map((r) => ref.get(roundKey(r)));
  const pairs = both.flatMap((r, i) => r.entries.map((p, k) => [before[i].entries[k], p, r]));
  const valid = pairs.filter(([x, y]) => x.finish && y.finish);
  const shifts = valid
    .map(([x, y, r]) => ({
      room: r.room,
      turn: r.turn,
      seat: y.seat,
      from: x.finish,
      to: y.finish,
      loss: y.finish - x.finish,
    }))
    .sort((a, b) => b.loss - a.loss);
  return {
    matched: both.length,
    closeBefore: count(before, (r) => r.close),
    closeAfter: count(both, (r) => r.close),
    cutoffBefore: count(before, (r) => sides(r.entries, "built", r.first + 120)),
    cutoffAfter: count(both, (r, i) => sides(r.entries, "built", before[i].first + 120)),
    lost: count(pairs, ([x, y]) => x.finish && !y.finish),
    gained: count(pairs, ([x, y]) => !x.finish && y.finish),
    valid: valid.length,
    time: avg(shifts, (p) => p.loss),
    slow: avg(
      valid.filter(([x]) => x.wpm < 30),
      ([x, y]) => y.finish - x.finish,
    ),
    first: avg(
      both.filter((r) => r.first && ref.get(roundKey(r)).first),
      (r) => r.first - ref.get(roundKey(r)).first,
    ),
    last: avg(
      both.filter((r) => r.last && ref.get(roundKey(r)).last),
      (r) => r.last - ref.get(roundKey(r)).last,
    ),
    delayed: shifts.slice(0, 5),
    faster: shifts.slice(-5),
  };
}
if (import.meta.main) {
  const [base, output, ...selected] = process.argv.slice(2);
  if (!base || !output) throw Error("Expected evidence directory and new output directory");
  mkdirSync(output, { recursive: true });
  const arms = ["control", ...selected],
    controls = new Map(),
    summaries = {},
    refs = {},
    ledger = [];
  const full = draw("discovery", 3, 9),
    groups = {
      main: full.slice(0, 21),
      extra: full.slice(21),
      regression: [48116, 47611, 48012, 42812],
      pressure: [8801, 23342, 30974],
    };
  for (const arm of arms)
    for (const [name, rooms] of Object.entries(groups)) {
      const id = arm + (name === "main" ? "" : "-" + name),
        dir = join(base, id);
      if (["control", "freight"].includes(arm) && name === "pressure") continue;
      if (name === "extra" && arm !== "control" && !existsSync(dir)) continue;
      const { rows, ...receipt } = collectInlet(dir, rooms, arm, controls);
      if (arm === "control") for (const r of rows) controls.set(roundKey(r), r);
      const original = [...controls.values()].filter((r) => rooms.includes(r.room));
      refs[id] = receipt;
      summaries[id] = { ...summarize(rows), paired: pairedInlet(original, rows) };
      if (name === "main") {
        const s = summaries[id];
        console.log(
          id,
          s.rounds,
          s.full,
          s.close,
          s.piers,
          s.paired.cutoffAfter,
          s.paired.time?.toFixed(1),
          s.stops.map(([r, t]) => r + "R" + t).join(","),
        );
      }
      for (const row of rows) ledger.push(JSON.stringify({ study: id, ...row }));
    }
  const dump = (name, v) => writeFileSync(join(output, name), v);
  dump("trials.jsonl.gz", gzipSync(ledger.join("\n") + "\n", { level: 9 }));
  dump("results.json.gz", gzipSync(JSON.stringify(summaries) + "\n", { level: 9 }));
  dump("receipts.json", JSON.stringify(refs, null, 2) + "\n");
}
