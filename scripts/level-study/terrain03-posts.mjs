import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const [root, group, out] = process.argv.slice(2);
assert(root && group && out);
const dir = join(root, group),
  manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
assert(events.at(-1).complete);
const summary = Array.from({ length: 7 }, () => ({
  turns: 0,
  checks: 0,
  bankSpans: 0,
  rides: 0,
  east: 0,
  across: 0,
  distance: 0,
}));
const details = [];
for (const room of [...manifest.rooms].sort((a, b) => a - b)) {
  const bytes = readFileSync(join(dir, room + ".json.gz"));
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    events.find((e) => e.room === room).sha256,
  );
  const { rows } = JSON.parse(gunzipSync(bytes));
  for (const r of rows) {
    const k = (r.profile * 137 + Math.floor(r.profile / 6)) % 7,
      s = summary[k],
      creek = r.geometry.path.creek;
    s.turns++;
    const draws = r.draws
      .filter((d) => d.attempt?.postCheck)
      .map((d) => {
        const p = d.attempt.postCheck,
          feet = p.posts ?? [];
        s.checks++;
        const span =
          feet.length === 2 &&
          feet[0].x <= creek.left &&
          feet[1].x >= creek.right &&
          feet.every((f) => f.y === 320);
        s.bankSpans += Number(span);
        return {
          seat: d.seat,
          phrase: d.phrase,
          submitted: d.submitted,
          position: d.attempt.position,
          facing: d.attempt.facing,
          target: d.attempt.target,
          initial: d.attempt.initial,
          placed: d.placed,
          postCheck: p,
          bankSpan: span,
        };
      });
    const rides = [];
    r.racers.forEach((p, i) => {
      for (const c of p.cables ?? []) {
        if (c[1] !== "long zip line") continue;
        const east = c[6] > c[5] && c[7] > 0;
        const across = east && Math.min(c[6], creek.right) - Math.max(c[5], creek.left) >= 120;
        s.rides++;
        s.east += Number(east);
        s.across += Number(across);
        s.distance += Math.max(0, c[6] - c[5]);
        rides.push({ seat: i + 1, finish: p.finish, observation: c, east, across });
      }
    });
    if (draws.length || rides.length)
      details.push({ room, turn: r.turn, profile: r.profile, k, creek, draws, rides });
  }
}
writeFileSync(out + ".json", JSON.stringify(summary, null, 2));
writeFileSync(out + ".details.json.gz", gzipSync(JSON.stringify(details)));
