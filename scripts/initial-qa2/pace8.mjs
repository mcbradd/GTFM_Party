import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep path resolution after the archive reader.

import { join } from "node:path";

// Keep hashing after the archived file imports.

import { createHash } from "node:crypto";

// Retain the original capture order.

import { draw } from "../level-analysis-demo-draw.mjs";

const [root, out] = process.argv.slice(2);
const read = (...p) => readFileSync(join(root, ...p));
const sha = (b) => createHash("sha256").update(b).digest("hex");
const rooms = draw("fresh", 6, 6, [41119, 46812]);
const report = { rooms: rooms.length, journals: {}, censored: [], matched: 0 };
function panel(arm, src) {
  const meta = JSON.parse(read(arm, "manifest.json"));
  assert.equal(meta.src, src);
  assert.equal(meta.arm, "control");
  assert.deepEqual(meta.rooms, rooms);
  const journal = read(arm, "events.jsonl");
  const events = journal
    .toString()
    .trimEnd()
    .split(/\r?\n/)
    .map((s) => JSON.parse(s));
  const done = events.pop();
  assert(done.complete && done.rooms === 42);
  assert.deepEqual(events.map((e) => e.room).sort(), rooms.slice().sort());
  report.journals[arm] = sha(journal);
  return (room) => {
    const item = read(arm, room + ".json.gz"),
      event = events.find((e) => e.room === room);
    assert.equal(sha(item), event.sha256);
    const p = JSON.parse(gunzipSync(item));
    assert.equal(p.room, room);
    assert.equal(p.arm, "control");
    return p.rows;
  };
}
const original = panel("v7-fresh-replay", "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95");
const proposed = panel("v8-fresh-replay", "051a0e8216a733550eefba8738e053962584c6a7");
const slow = [];
for (const room of rooms) {
  const a = original(room),
    b = proposed(room);
  assert.equal(a.length, b.length);
  for (const [i, v] of a.entries()) {
    const z = b[i];
    assert.equal(v.profile, z.profile);
    assert.deepEqual(v.wpm, z.wpm);
    assert.equal(v.censored, z.censored);
    if (z.censored) {
      assert.equal(i, b.length - 1);
      assert.equal(v.scores, null);
      assert.equal(z.scores, null);
      assert.deepEqual(
        v.racers.map((p) => !p.finish),
        z.racers.map((p) => !p.finish),
      );
      report.censored.push([room, i + 1]);
      continue;
    }
    report.matched++;
    for (const [j, wpm] of v.wpm.entries()) {
      if (wpm >= 30) continue;
      const snapshot = (t) => {
        const p = t.racers[j];
        assert(p.finish > 0);
        const requests = t.draws.filter((d) => d.seat === j);
        const lineDenied = requests.some(
          (d) => d.phrase === "long zip line" && d.accepted === false,
        );
        const beats = t.racers.filter((q) => q.finish > p.finish).length;
        const last = Math.max(...t.racers.map((p) => p.finish));
        const attempts = requests.map((d) => [
          d.phrase,
          d.tick,
          d.submitted,
          d.corrections,
          d.accepted ? true : (d.attempt?.reason ?? "pending"),
        ]);
        return {
          finish: p.finish,
          far: p.farTick,
          creek: p.creekTick,
          bank: p.bankTick,
          third: p.third,
          beats,
          last,
          lineDenied,
          attempts,
        };
      };
      const before = snapshot(v),
        after = snapshot(z),
        delay = after.finish - before.finish,
        last = after.last - before.last;
      const loss =
        !before.lineDenied &&
        after.lineDenied &&
        delay >= 360 &&
        (after.beats < before.beats || last >= 360);
      const reversal =
        before.lineDenied &&
        !after.lineDenied &&
        delay <= -360 &&
        (after.beats > before.beats || last <= -360);
      slow.push({
        room,
        turn: i + 1,
        seat: j + 1,
        wpm,
        delay,
        loss,
        reversal,
        before,
        after,
      });
    }
  }
}
const sums = (rows) => {
  const values = rows.map((q) => q.delay).sort((a, b) => a - b),
    n = values.length;
  const sum = (x) => x.reduce((t, v) => t + v, 0);
  const median = (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2;
  const slower = values.filter((a) => a > 0),
    faster = values.filter((a) => a < 0);
  return {
    n,
    total: sum(values),
    mean: sum(values) / n,
    median,
    slower: slower.length,
    delayed: sum(slower),
    faster: faster.length,
    saved: -sum(faster),
    equal: n - slower.length - faster.length,
    loss: rows.filter((x) => x.loss).length,
    reversal: rows.filter((x) => x.reversal).length,
  };
};
const changed = slow.filter((p) => [1, 5, 6].includes(p.turn)).sort((a, b) => a.delay - b.delay);
report.overall = sums(slow);
report.changed = sums(changed);
report.limit = 60;
report.passed = report.changed.total <= report.limit * report.changed.n;
report.byTurn = Object.fromEntries(
  [1, 2, 3, 4, 5, 6].map((turn) => [turn, sums(slow.filter((p) => p.turn === turn))]),
);
report.columns = ["room", "turn", "seat", "WPM", "delay"];
report.pairs = changed.map((p) => [p.room, p.turn, p.seat, p.wpm, p.delay]);
report.extremes = changed.filter((p) => Math.abs(p.delay) >= 700);
console.log(report.matched, report.overall, report.changed, report.byTurn);
writeFileSync(join(out, "pace8.json"), JSON.stringify(report, null, 2) + "\n");
