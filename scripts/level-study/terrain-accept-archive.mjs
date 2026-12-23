import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const [root, out, ...groups] = process.argv.slice(2);
assert(root && out && groups.length);
const receipts = {},
  summary = {};
for (const group of groups) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  receipts[group] = { manifest, hashes: {} };
  summary[group] = [];
  for (const e of events.filter((x) => x.room !== undefined).sort((a, b) => a.room - b.room)) {
    const bytes = readFileSync(join(dir, e.room + ".json.gz"));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), e.sha256);
    receipts[group].hashes[e.room] = e.sha256;
    const { rows } = JSON.parse(gunzipSync(bytes));
    assert.equal(rows.length, e.races);
    for (const r of rows) {
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      summary[group].push({
        room: r.room,
        turn: r.turn,
        profile: r.profile,
        ticks: r.ticks,
        censored: r.censored,
        creek: r.geometry.path.creek,
        draws: r.draws.map((d) => ({
          seat: d.seat,
          phrase: d.phrase,
          tick: d.tick,
          submitted: d.submitted,
          accepted: d.accepted,
          x: d.x,
          y: d.y,
          placed: d.placed,
          reason: d.attempt?.reason,
        })),
        racers: r.racers.map((p) => ({
          finish: p.finish,
          at: p.at,
          assists: p.assists,
          used: p.used,
          waterTicks: p.waterTicks,
          cables: p.cables,
          supports: p.supports,
          route: p.route,
          climbs: p.climbs,
          path: p.path?.filter(
            (v, i, a) => i % 8 === 0 || v[3] !== a[i - 1]?.[3] || v[5] !== a[i - 1]?.[5],
          ),
        })),
      });
    }
  }
}
for (const [name, data] of [
  ["receipts", receipts],
  ["summary", summary],
])
  writeFileSync(join(out, name + ".json.gz"), gzipSync(JSON.stringify(data)), { flag: "wx" });
