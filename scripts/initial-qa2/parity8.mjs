import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const [root, liveDir, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const src = execFileSync("git", ["rev-parse", "HEAD:src"], {
  encoding: "utf8",
}).trim();
const read = (...p) => readFileSync(join(...p));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const parse = (raw) => JSON.parse(gunzipSync(raw));
const receipt = { src, journals: {}, panels: {}, censored: [], newDenials: [] };
const liveBytes = read(liveDir, "48116.json.gz"),
  native = parse(liveBytes);
assert.equal(native.src, src);
assert.equal(native.completed.length, 6);
assert.deepEqual(native.errors, []);
const npc = {
  sha: sha(liveBytes),
  rooms: 1,
  rounds: 0,
  placed: 0,
  uses: 0,
  finish: [],
  totals: [],
};
receipt.native = npc;
const stone = {
  kind: "rock",
  attachmentPoint: "Single",
  rigidity: 10,
  x: 280,
  width: 60,
  y: 304,
  bottom: 320,
};
function panel(name) {
  const meta = JSON.parse(read(root, name, "manifest.json"));
  const journal = read(root, name, "events.jsonl");
  const events = journal
    .toString()
    .trimEnd()
    .split(/\r?\n/)
    .map((s) => JSON.parse(s));
  const done = events.pop();
  assert(done.complete);
  assert.equal(done.rooms, meta.rooms.length);
  assert.deepEqual(events.map((v) => v.room).sort(), meta.rooms.slice().sort());
  assert.equal(meta.censor, 14400);
  assert(meta.shore);
  if (name.startsWith("v8-")) {
    assert.equal(meta.src, src);
    assert.equal(meta.arm, "control");
    assert(meta.attribution && meta.observer && meta.piers);
    receipt.observer ??= meta.observer;
    assert.equal(receipt.observer, meta.observer);
    receipt.piers ??= meta.piers;
    assert.equal(receipt.piers, meta.piers);
  }
  receipt.journals[name] = sha(journal);
  return {
    meta,
    load(room) {
      const item = read(root, name, room + ".json.gz"),
        event = events.find((e) => e.room === room);
      assert.equal(sha(item), event.sha256);
      const raw = parse(item);
      assert.equal(raw.room, room);
      assert.equal(raw.arm, meta.arm);
      assert.equal(raw.rows.length, event.races);
      return raw.rows;
    },
  };
}
const strip = (r) =>
  JSON.parse(
    JSON.stringify(r, (key, v) =>
      ["inlet", "attempt"].includes(key) ? undefined : v,
    ),
  );
const beats = (row, j) =>
  row.racers.filter((p) => p.finish > row.racers[j].finish).length;
function denied(room, r, old, seat, phrase) {
  const earlier = old.draws.find(
    (d) => d.phrase === phrase && d.seat === seat && d.accepted,
  );
  const d = r.draws.find(
    (v) => v.phrase === phrase && v.seat === seat && !v.accepted,
  );
  assert(earlier && d);
  assert.deepEqual(
    [d.tick, d.submitted, d.x, d.y, d.attempt.position],
    [
      earlier.tick,
      earlier.submitted,
      earlier.x,
      earlier.y,
      earlier.attempt.position,
    ],
  );
  assert.equal(d.attempt.reason, "no legal placement");
  assert.deepEqual(d.attempt.conflicts, []);
  const z = d.attempt.tests[0];
  assert.deepEqual(
    [z.w, z.h, z.target.x, z.target.y, z.below, z.layer, z.cable],
    [198, 8, 500, 312, 8, 0, false],
  );
  // For each possible support height, one complete body exclusion band
  // suffices to prove no gap. The bank and rock are the only bases in range.
  assert.deepEqual([...new Set(z.bases.map((p) => p.y))].sort(), [304, 320]);
  const witnesses = [];
  for (const height of [320, 304]) {
    const right = height === 320 ? 564 : 340 + 198 - 12; // 12 required support overlap.
    const y = height - 8;
    const j = z.bodies.findIndex(
      (p) => p.x - 212 < 436 && p.x + 212 > right && Math.abs(y - p.y) < 32,
    );
    assert(j >= 0 && j !== seat);
    const p = z.bodies[j];
    assert(
      z.blocked.some(
        (b) =>
          b.left === p.x - 212 &&
          b.right === p.x + 212 &&
          b.top === p.y - 32 &&
          b.bottom === p.y + 32,
      ),
    );
    witnesses.push({
      seat: j + 1,
      x: p.x,
      y: p.y,
      height,
      coverage: [436, right],
    });
  }
  const state = (v) => {
    const p = v.racers[seat];
    return {
      finish: p.finish,
      strict: beats(v, seat),
      score: v.scores[seat],
      last: Math.max(...v.racers.map((p) => p.finish)),
      used: p.used,
      third: p.third,
      far: p.farTick,
    };
  };
  receipt.newDenials.push({
    room,
    turn: r.maker + 1,
    seat: seat + 1,
    phrase,
    submitted: d.submitted,
    writer: d.attempt.position,
    formerly: earlier.placed,
    witnesses,
    original: state(old),
    candidate: state(r),
  });
}
function compareLive(r) {
  const n = native.completed[r.maker];
  assert.equal(n.generation, 8);
  assert(n.completed);
  for (const key of [
    "room",
    "profile",
    "hash",
    "maker",
    "wpm",
    "totals",
    "scores",
  ])
    assert.deepEqual(n[key], r[key]);
  assert.deepEqual(n.solids, r.geometry.path.solids);
  assert.deepEqual(
    n.start,
    Array(6).fill([
      { x: 135, y: 294 },
      { x: 0, y: 0 },
    ]),
  );
  assert.deepEqual(
    n.finish,
    r.racers.map((p) => p.finish),
  );
  assert.deepEqual(
    n.held,
    r.racers.map((p) => p.credits.at(-1)[1]),
  );
  npc.rounds++;
  npc.finish.push(n.finish);
  npc.totals.push(n.totals);
  npc.uses += n.held.reduce((k, ids) => k + ids.length, 0);
  const accepted = r.draws.filter((d) => d.accepted);
  assert.equal(accepted.length, n.accepted.length);
  for (const v of accepted) {
    const a = n.accepted.find(
      (p) => p.owner === v.seat && p.tick === v.submitted,
    );
    const { x, y, w, h, name } = v.placed;
    assert.deepEqual([a.name, a.at.x, a.at.y, a.w, a.h], [name, x, y, w, h]);
    npc.placed++;
    if (a.positions)
      assert.deepEqual(
        a.positions.map(([p, g]) => [p.x, p.y, g]),
        v.pressure,
      );
  }
  if (r.maker !== 4) return;
  const plank = n.accepted.find((p) => p.name === "fixed plank");
  assert.equal(plank.owner, 3);
  assert.equal(plank.tick, 306);
  const left = plank.at.x - plank.w / 2;
  assert(Math.abs(left - 356) < 1);
  assert.equal(left, plank.positions[5][0].x + 14);
  npc.plank = {
    left,
    top: plank.at.y - 8,
    stood: n.stood,
    casts: [],
    scores: r.scores,
  };
  assert.deepEqual(n.finish, [4422, 5994, 3698, 4800, 3684, 3858]);
  assert.deepEqual(r.scores, [2, 0, 4, 1, 6, 3]);
  for (const [seat, hitTick, standTick] of [
    [0, 640, 675],
    [3, 394, 431],
    [4, 314, 349],
  ]) {
    const [tick, owner, key, ids] = n.stood[seat];
    assert.deepEqual([tick, owner, key], [standTick, 3, "plank"]);
    assert.equal(ids.includes(key), seat === 3);
    assert.deepEqual(
      r.racers[seat].supports.find((p) => p[0] === "fixed plank").slice(0, 3),
      ["fixed plank", 3, tick],
    );
    const trace = native.observed.observations[seat].filter(
      (a) => a[0] >= hitTick && a[0] <= hitTick + 12,
    );
    const other = r.racers[seat].inlet;
    const hit = trace[0];
    assert(
      Math.abs(hit[1] - 338) < 1 && Math.abs(hit[2] + hit[8] - 304) < 0.01,
    );
    assert(hit[8] > 24 && hit[8] < 27 && trace[1][5] === 10);
    assert(
      trace.every((t) => !t[7] && t[6] === 1) && trace.some((t) => t[4] < -80),
    );
    for (const f of trace)
      assert.deepEqual(
        f.slice(0, 9),
        other.find((a) => a[0] === f[0]).slice(0, 9),
      );
    npc.plank.casts.push({
      seat: seat + 1,
      hit: hit.slice(0, 9),
      grace: trace[1][5],
      deflect: trace.find((t) => t[4] < -80).slice(0, 5),
      far: r.racers[seat].farTick,
    });
  }
}
for (const [part, prior] of [
  ["discovery", "freight"],
  ["stress", "freight-extra"],
  ["diagnostic", "freight-regression"],
]) {
  const candidate = panel("v8-" + part),
    before = panel("v7-" + part),
    probe = panel(prior);
  assert.deepEqual(candidate.meta.rooms, probe.meta.rooms);
  assert.deepEqual(candidate.meta.rooms, before.meta.rooms);
  const stats = {
    rooms: candidate.meta.rooms.length,
    rounds: 0,
    scored: 0,
    finishes: 0,
    crests: 0,
    submitted: 0,
  };
  receipt.panels[part] = stats;
  for (const room of candidate.meta.rooms) {
    const rows = candidate.load(room),
      ref = probe.load(room),
      old = before.load(room);
    assert.equal(rows.length, ref.length);
    const totals = Array(6).fill(0);
    for (const [i, r] of rows.entries()) {
      stats.rounds++;
      assert.equal(r.profile, 6 * room + i);
      assert.equal(r.maker, i);
      const q = strip(ref[i]);
      assert(q.hash.startsWith("#race=7."));
      q.hash = q.hash.replace("#race=7.", "#race=8.");
      q.geometry.generation = 8;
      assert.deepEqual(strip(r), q);
      const has = [0, 4, 5].includes(i);
      stats.crests += +has;
      assert.equal(r.geometry.path.solids.length, has ? 4 : 3);
      if (has) assert.deepEqual(r.geometry.path.solids.at(-1), stone);
      stats.submitted += r.draws.filter(
        (d) => d.submitted !== undefined,
      ).length;
      if (r.censored) {
        assert.equal(r.scores, null);
        assert.equal(r.totals, null);
        assert.equal(r.ticks, 14400);
        assert.equal(rows.length, i + 1);
        receipt.censored.push([
          room,
          i + 1,
          r.racers.findIndex((p) => !p.finish) + 1,
        ]);
      } else stats.scored++;
      for (const [j, p] of r.racers.entries()) {
        if (p.finish !== null) {
          stats.finishes++;
          assert(p.assists >= 3 && p.finish <= r.ticks);
        }
        if (r.censored) continue;
        const points = beats(r, j) + Number(j === i);
        totals[j] += points;
        assert.equal(r.scores[j], points);
        assert.equal(r.totals[j], totals[j]);
      }
      if (room === 48116) compareLive(r);
      for (const [id, turn, seat, phrase] of [
        [28647, 5, 6, "tree trunk"],
        [104, 6, 4, "railway"],
        [27856, 1, 3, "plank"],
        [48012, 1, 4, "railway"],
      ]) {
        if (id === room && turn === i + 1)
          denied(room, r, old[i], seat - 1, phrase);
      }
    }
  }
}
assert.equal(receipt.newDenials.length, 4);
assert.deepEqual(
  receipt.censored.map((q) => q[0]).sort(),
  [17598, 18536, 47611, 48012],
);
console.log(receipt.panels, npc.placed, npc.uses);
writeFileSync(
  join(out, "parity8.json"),
  JSON.stringify(receipt, null, 2) + "\n",
);
