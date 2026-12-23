import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root, ...pairs] = process.argv.slice(2),
  result = {};
const read = (group, room) =>
  JSON.parse(gunzipSync(readFileSync(join(root, group, room + ".json.gz")))).rows;
for (const pair of pairs) {
  const [capped, extended] = pair.split(":");
  const events = readFileSync(join(root, capped, "events.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map(JSON.parse);
  result[pair] = [];
  for (const e of events.filter((e) => e.censored).sort((a, b) => a.room - b.room)) {
    const prefix = read(capped, e.room).at(-1),
      long = read(extended, e.room)[prefix.turn - 1];
    assert.equal(prefix.ticks, 14400);
    for (const [i, p] of prefix.racers.entries())
      assert.deepEqual(
        (long.racers[i].path ?? []).filter((v) => v[0] <= 14400),
        p.path ?? [],
        `prefix ${e.room}/${i}`,
      );
    result[pair].push({
      room: e.room,
      turn: prefix.turn,
      ticks: long.ticks,
      censored: long.censored,
      stranded: long.racers.flatMap((p, i) =>
        p.finish === null
          ? [
              {
                seat: i + 1,
                at: p.at,
                assists: p.assists,
                samples: p.path?.slice(-70),
                credits: p.credits,
                climbs: p.climbs,
                waterTicks: p.waterTicks,
              },
            ]
          : [],
      ),
    });
  }
}
console.log(JSON.stringify(result, null, 2));
