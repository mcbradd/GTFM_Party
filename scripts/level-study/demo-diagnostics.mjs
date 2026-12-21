// Recheck unresolved observations at four times the observation limit and
// retain direct contact evidence for the inherited first-crossing failure.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const [root, tag, out] = process.argv.slice(2);
const load = (folder, room) => {
  const dir = join(root, folder);
  const log = readFileSync(join(dir, "events.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  assert(log.at(-1).complete);
  const event = log.find((e) => e.room === room);
  const bytes = readFileSync(join(dir, `${room}.json.gz`));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), event.sha256);
  const result = JSON.parse(gunzipSync(bytes));
  assert.equal(result.room, room);
  assert.equal(result.arm, "control");
  return { digest: event.sha256, rows: result.rows };
};
const extended = [];
for (const key of ["base", `candidate-${tag}`]) {
  for (const room of [47611, 48012, 42812, 48116]) {
    const short = load(`${key}-fresh`, room),
      long = load(`${key}-extended`, room);
    assert.equal(long.rows.length, short.rows.length);
    const r = long.rows.at(-1);
    if (!r.censored) assert.deepEqual(long.rows, short.rows);
    else {
      assert.deepEqual(long.rows.slice(0, -1), short.rows.slice(0, -1));
      const prior = short.rows.at(-1);
      assert(prior.censored && prior.ticks === 14400 && r.ticks === 57600);
      assert(r.scores === null && r.totals === null);
      assert.deepEqual(r.draws, prior.draws);
      for (const [i, p] of r.racers.entries()) {
        const older = prior.racers[i];
        assert.equal(p.finish, older.finish);
        assert.deepEqual(p.samples.slice(0, older.samples.length), older.samples);
        if (p.finish) continue;
        assert.deepEqual(p.route, older.route);
        assert.deepEqual(p.credits, older.credits);
        for (const sample of p.samples.slice(-70))
          assert.deepEqual(sample.slice(1), p.samples.at(-1).slice(1));
      }
    }
    extended.push({
      key,
      room,
      turn: r.maker + 1,
      short: short.digest,
      long: long.digest,
      ticks: r.ticks,
      censored: r.censored,
      finishes: r.racers.map((p) => p.finish),
      draws: r.draws,
      unresolved: r.racers
        .map((p, i) =>
          p.finish ? null : { seat: i + 1, credits: p.credits, route: p.route, samples: p.samples },
        )
        .filter(Boolean),
    });
  }
}

const focus = load(`candidate-${tag}-inlet`, 48116);
assert.deepEqual(
  JSON.parse(JSON.stringify(focus.rows, (k, v) => (k === "inlet" ? undefined : v))),
  load(`candidate-${tag}-fresh`, 48116).rows,
);
const inlet = focus.rows[4].racers.map((p) => p.inlet);
const at = (seat, tick) => inlet[seat - 1].find((row) => row[0] === tick);
const x = at(6, 307)[1];
for (const seat of [1, 4, 5]) {
  const last = at(seat, 14400);
  const plank = last[9].find((body) => body[0] === "fixed plank");
  assert(Math.abs(plank[1] - plank[3] / 2 - x - 14) < 0.001);
  assert(last[1] > 340 && last[1] < plank[1] - plank[3] / 2);
  assert.deepEqual(last.slice(5, 9), [0, 1, false, null]);
}
assert.deepEqual(at(6, 308).slice(5, 9), [9, 1, true, null]);
const receipt = {
  extended,
  inlet: {
    digest: focus.digest,
    columns: ["tick", "x", "y", "vx", "vy", "grace", "direction", "jump", "rayTOI", "bodies"],
    samples: inlet,
  },
};
writeFileSync(out, gzipSync(JSON.stringify(receipt), { level: 9 }), { flag: "wx" });
