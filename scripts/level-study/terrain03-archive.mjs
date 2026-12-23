import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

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
  for (const e of events.filter((e) => e.room !== undefined).sort((a, b) => a.room - b.room)) {
    const bytes = readFileSync(join(dir, e.room + ".json.gz"));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), e.sha256);
    receipts[group].hashes[e.room] = e.sha256;
    const { rows } = JSON.parse(gunzipSync(bytes));
    assert.equal(rows.length, e.races);
    if (group.startsWith("diagnostic-") || group.startsWith("contact-")) continue;
    for (const r of rows) {
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      rounds[group].push({
        room: r.room,
        turn: r.turn,
        profile: r.profile,
        ticks: r.ticks,
        censored: r.censored,
        geometry: r.geometry,
        shore: r.shore,
        wpm: r.wpm,
        draws: r.draws.map((d) => ({
          seat: d.seat,
          phrase: d.phrase,
          tick: d.tick,
          submitted: d.submitted,
          accepted: d.accepted,
          position: d.attempt?.position,
          facing: d.attempt?.facing,
          target: d.attempt?.target,
          reason: d.attempt?.reason,
          postCheck: d.attempt?.postCheck,
          placed: d.placed,
        })),
        racers: r.racers.map((p, i) => ({
          finish: p.finish,
          at: p.at,
          side: classify(p, i, r.geometry),
          firstDry: p.firstDry,
          secondDry: p.secondDry,
          waterTicks: p.waterTicks,
          logSupport: p.logSupport,
          supports: p.supports,
          cables: p.cables,
          climbs: p.climbs,
          route: p.route,
          layers: p.layers,
          path: p.path?.filter(
            (v, j, a) => j % 8 === 0 || v[3] !== a[j - 1]?.[3] || v[5] !== a[j - 1]?.[5],
          ),
        })),
      });
    }
  }
  assert.deepEqual(
    Object.keys(receipts[group].hashes)
      .map(Number)
      .sort((a, b) => a - b),
    [...manifest.rooms].sort((a, b) => a - b),
  );
}
for (const [name, data] of [
  ["receipts", receipts],
  ["rounds", rounds],
])
  writeFileSync(out + "." + name + ".json.gz", gzipSync(JSON.stringify(data)), { flag: "wx" });
