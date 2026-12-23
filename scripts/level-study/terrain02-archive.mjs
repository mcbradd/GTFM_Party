import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify, closePiers } from "./piers.mjs";

// Archive checked raw receipts and compact actual path evidence for each round.
const [root, out, ...groups] = process.argv.slice(2);
assert(root && out && groups.length);
const receipts = {},
  rounds = {};
for (const group of groups) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  receipts[group] = { manifest, hashes: {} };
  rounds[group] = [];
  const seen = new Set();
  for (const event of events.filter((e) => e.room !== undefined).sort((a, b) => a.room - b.room)) {
    assert(!seen.has(event.room));
    seen.add(event.room);
    const bytes = readFileSync(join(dir, event.room + ".json.gz"));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), event.sha256);
    receipts[group].hashes[event.room] = event.sha256;
    const { rows } = JSON.parse(gunzipSync(bytes));
    assert.equal(rows.length, event.races);
    for (const row of rows) {
      assert.deepEqual(row.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      rounds[group].push({
        room: row.room,
        turn: row.turn,
        profile: row.profile,
        ticks: row.ticks,
        censored: row.censored,
        geometry: row.geometry,
        wpm: row.wpm,
        close: !row.censored && closePiers(row),
        draws: row.draws.map((d) => ({
          seat: d.seat,
          phrase: d.phrase,
          tick: d.tick,
          submitted: d.submitted,
          accepted: d.accepted,
          reason: d.attempt?.reason,
          x: d.x,
          y: d.y,
          placed: d.placed,
        })),
        racers: row.racers.map((p, i) => ({
          finish: p.finish,
          at: p.at,
          side: classify(p, i, row.geometry),
          waterTicks: p.waterTicks,
          logSupport: p.logSupport,
          supports: p.supports,
          cables: p.cables,
          route: p.route,
          climbs: p.climbs,
          layers: p.layers,
          path: p.path?.filter(
            (v, j, a) => j % 8 === 0 || v[3] !== a[j - 1]?.[3] || v[5] !== a[j - 1]?.[5],
          ),
        })),
      });
    }
  }
  assert.deepEqual(
    [...seen].sort((a, b) => a - b),
    [...manifest.rooms].sort((a, b) => a - b),
  );
}
for (const [name, data] of [
  ["receipts", receipts],
  ["rounds", rounds],
])
  writeFileSync(join(out, name + ".json.gz"), gzipSync(JSON.stringify(data)), { flag: "wx" });
