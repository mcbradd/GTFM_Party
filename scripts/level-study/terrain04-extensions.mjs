import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, ...arms] = process.argv.slice(2);
assert(root && arms.length);
const read = (g, n) => JSON.parse(gunzipSync(readFileSync(join(root, g, n + ".json.gz")))).rows;
const result = {};
for (const arm of arms) {
  const capped = "fresh-" + arm,
    dir = join(root, capped);
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  const records = [];
  for (const e of events.filter((e) => e.censored)) {
    const prefix = read(capped, e.room).at(-1),
      long = read("extended-" + arm, e.room)[prefix.turn - 1];
    assert.equal(prefix.ticks, 14400);
    for (const [i, p] of prefix.racers.entries())
      assert.deepEqual(
        (long.racers[i].path ?? []).filter((v) => v[0] <= 14400),
        p.path ?? [],
      );
    records.push({
      room: e.room,
      turn: prefix.turn,
      ticks: long.ticks,
      censored: long.censored,
      racers: long.racers.map((p, i) => ({
        seat: i + 1,
        finish: p.finish,
        assists: p.assists,
        at: p.at,
        lastSamples: p.finish === null ? p.path?.slice(-8) : undefined,
      })),
    });
  }
  result[arm] = records;
}
console.log(JSON.stringify(result, null, 2));
