import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verifyTerrain } from "./terrain-geometry.mjs";

const [root, out, ...groups] = process.argv.slice(2);
assert(root && out && groups.length);
const sha = (b) => createHash("sha256").update(b).digest("hex");
const receipts = {},
  summaries = {};
for (const group of groups) {
  const dir = join(root, group),
    manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  const entries = events.filter((e) => e.room !== undefined);
  assert.equal(new Set(entries.map((e) => e.room)).size, manifest.rooms.length);
  receipts[group] = { manifest, hashes: {} };
  summaries[group] = [];
  for (const e of entries.sort((a, b) => a.room - b.room)) {
    assert(manifest.rooms.includes(e.room));
    const bytes = readFileSync(join(dir, e.room + ".json.gz"));
    assert.equal(sha(bytes), e.sha256);
    receipts[group].hashes[e.room] = e.sha256;
    const { rows } = JSON.parse(gunzipSync(bytes));
    assert.equal(rows.length, e.races);
    for (const [i, r] of rows.entries()) {
      assert.equal(r.turn, i + 1);
      verifyTerrain(r.geometry, r.profile, manifest.arm);
      assert.deepEqual(r.openingState, {
        props: 0,
        parcel: false,
        switch: false,
        snacks: 0,
        builds: [0, 0, 0, 0, 0, 0],
      });
      assert(!("scores" in r) && !("totals" in r));
      const order = r.racers
        .map((p, seat) => [seat + 1, p.finish])
        .filter((x) => x[1] !== null)
        .sort((a, b) => a[1] - b[1]);
      summaries[group].push({
        room: e.room,
        turn: i + 1,
        profile: r.profile,
        ticks: r.ticks,
        censored: r.censored,
        order,
        wpm: r.wpm,
        shore: r.shore,
        draws: r.draws.map((d) => ({
          seat: d.seat,
          phrase: d.phrase,
          tick: d.tick,
          x: d.x,
          y: d.y,
          layer: d.layer,
          due: d.due,
          submitted: d.submitted,
          accepted: d.accepted,
          corrections: d.corrections,
          placed: d.placed,
          reason: d.attempt?.reason,
          submittedAt: d.attempt?.position,
          conflicts: d.attempt?.conflicts,
        })),
        geometry: {
          generation: r.geometry.generation,
          offset: r.geometry.upperOffset,
          creek: r.geometry.path.creek,
          log: r.geometry.path.solids.find((s) => s.kind === "log"),
          decks: r.geometry.shelves
            .filter((s) => s.kind === "viaduct")
            .map((s) => [s.x, s.y, s.width]),
        },
        racers: r.racers.map((p) => ({
          finish: p.finish,
          at: p.at,
          assists: p.assists,
          used: p.used,
          waterTicks: p.waterTicks,
          route: p.route,
          supports: p.supports,
          cables: p.cables,
          nearTick: p.nearTick,
          farTick: p.farTick,
          creekTick: p.creekTick,
          bankTick: p.bankTick,
          millTick: p.millTick,
          firstDry: p.firstDry,
          secondDry: p.secondDry,
          samples: p.samples,
          controls: p.controls,
          path: p.path?.filter(
            (v, i, a) =>
              i % 4 === 0 ||
              v[3] !== a[i - 1]?.[3] ||
              v[5] !== a[i - 1]?.[5] ||
              v[6] !== a[i - 1]?.[6],
          ),
          targets: p.targets,
        })),
      });
    }
  }
}
for (const [name, data] of [
  ["receipts", receipts],
  ["summaries", summaries],
])
  writeFileSync(join(out, name + ".json.gz"), gzipSync(JSON.stringify(data)), { flag: "wx" });
