import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, out, ...groups] = process.argv.slice(2);
assert(root && out && groups.length);
const receipts = {},
  rooms = {},
  severe = {};
for (const group of groups) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  receipts[group] = { manifest, hashes: {} };
  rooms[group] = [];
  severe[group] = [];
  for (const n of [...manifest.rooms].sort((a, b) => a - b)) {
    const bytes = readFileSync(join(dir, n + ".json.gz"));
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.equal(hash, events.find((e) => e.room === n)?.sha256);
    receipts[group].hashes[n] = hash;
    const { rows } = JSON.parse(gunzipSync(bytes));
    rooms[group].push({
      room: n,
      turns: rows.map((r) => ({
        turn: r.turn,
        profile: r.profile,
        ticks: r.ticks,
        censored: r.censored,
        wpm: r.wpm,
        offset: r.geometry.upperOffset,
        creekWidth: r.geometry.path.creek.right - r.geometry.path.creek.left,
        racers: r.racers.map((p, i) => ({
          finish: p.finish,
          side: classify(p, i, r.geometry),
          at: p.at,
          assists: p.assists,
          water: p.waterTicks,
          firstDry: p.firstDry,
          secondDry: p.secondDry,
          roof: p.roof,
          log: p.logSupport,
          supports: p.supports?.map((s) => [s[0], s[1], s[2], s[3], s[4], s[5]]),
        })),
      })),
    });
  }
}
const anchor = rooms["fresh-live"];
if (anchor && rooms["fresh-actual12"]) {
  const trial = rooms["fresh-actual12"];
  for (let n = 0; n < anchor.length; n++)
    for (let t = 0; t < 6; t++) {
      const a = anchor[n].turns[t],
        b = trial[n].turns[t];
      if (!a || !b || a.censored || b.censored) continue;
      for (let i = 0; i < 6; i++)
        if (b.racers[i].finish - a.racers[i].finish >= 360)
          severe["fresh-actual12"].push({
            room: anchor[n].room,
            turn: t + 1,
            seat: i + 1,
            delay: b.racers[i].finish - a.racers[i].finish,
            base: a.racers[i],
            trial: b.racers[i],
          });
    }
}
for (const [name, value] of [
  ["receipts", receipts],
  ["rooms", rooms],
  ["severe", severe],
])
  writeFileSync(out + "." + name + ".json.gz", gzipSync(JSON.stringify(value)), { flag: "wx" });
