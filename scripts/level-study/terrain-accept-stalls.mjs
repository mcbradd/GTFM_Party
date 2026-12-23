import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [root] = process.argv.slice(2);
const read = (group, file) => JSON.parse(gunzipSync(readFileSync(join(root, group, file)))).rows;
const cases = [];
for (const file of readdirSync(join(root, "candidateExtended")).filter((f) => f.endsWith(".gz"))) {
  const extended = read("candidateExtended", file),
    fresh = read("candidateFresh", file),
    live = read("liveFresh", file);
  const r = extended.at(-1),
    prior = fresh.at(-1);
  assert.equal(r.turn, prior.turn);
  assert.equal(r.ticks, 57600);
  assert(r.censored);
  const seats = r.racers.map((p, i) => {
    const samples = (p.samples ?? []).slice(-70);
    const stable =
      samples.length === 70 &&
      samples.every((s) => s.slice(1).every((v, k) => v === samples[0][k + 1]));
    return {
      seat: i + 1,
      finish: p.finish,
      credits: p.assists,
      at: p.at,
      stable,
      firstStableSample: samples[0],
      lastSample: samples.at(-1),
      liveFinish: live[r.turn - 1]?.racers[i].finish,
      draws: r.draws
        .filter((d) => d.seat === i)
        .map((d) => ({
          phrase: d.phrase,
          tick: d.tick,
          submitted: d.submitted,
          accepted: d.accepted,
          x: d.x,
          reason: d.attempt?.reason,
        })),
    };
  });
  for (const [i, p] of r.racers.entries())
    if (p.finish === null) {
      const sample = p.samples?.find((s) => s[0] === 14400);
      if (sample && prior.racers[i].at) assert.deepEqual(sample.slice(1, 3), prior.racers[i].at);
    }
  cases.push({ room: r.room, turn: r.turn, ticks: r.ticks, censored: r.censored, seats });
}
console.log(JSON.stringify(cases, null, 2));
