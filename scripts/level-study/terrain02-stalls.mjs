import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, capped, extended] = process.argv.slice(2);
const events = readFileSync(join(root, capped, "events.jsonl"), "utf8")
  .trim()
  .split("\n")
  .map(JSON.parse);
const read = (group, room) =>
  JSON.parse(gunzipSync(readFileSync(join(root, group, room + ".json.gz")))).rows;
const result = [];
for (const e of events.filter((e) => e.censored).sort((a, b) => a.room - b.room)) {
  const prefix = read(capped, e.room).at(-1),
    long = read(extended, e.room)[prefix.turn - 1];
  assert.equal(prefix.ticks, 14400);
  for (const [i, p] of prefix.racers.entries()) {
    const samples = (long.racers[i].path ?? []).filter((v) => v[0] <= 14400);
    assert.deepEqual(samples, p.path ?? [], `prefix ${e.room}/${prefix.turn}/${i + 1}`);
  }
  result.push({
    room: e.room,
    turn: prefix.turn,
    extendedTicks: long.ticks,
    censored: long.censored,
    stranded: long.racers.flatMap((p, i) =>
      p.finish === null
        ? [
            {
              seat: i + 1,
              at: p.at,
              assists: p.assists,
              finalSamples: p.path?.slice(-70),
              credits: p.credits,
              climbs: p.climbs,
            },
          ]
        : [],
    ),
  });
}
console.log(JSON.stringify(result, null, 2));
