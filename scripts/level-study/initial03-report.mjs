import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

const [root, output, ...groups] = process.argv.slice(2);
assert(root && output && groups.length);
const sha = (b) => createHash("sha256").update(b).digest("hex");
const receipts = {},
  rounds = {};
for (const group of groups) {
  const dir = join(root, group);
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json")));
  const events = readFileSync(join(dir, "events.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
  assert(events.at(-1).complete);
  const entries = events.filter((e) => e.room !== undefined);
  assert.equal(entries.length, manifest.rooms.length);
  assert.equal(new Set(entries.map((e) => e.room)).size, entries.length);
  receipts[group] = { manifest, entries: {} };
  rounds[group] = [];
  for (const event of entries.sort((a, b) => a.room - b.room)) {
    assert(manifest.rooms.includes(event.room));
    const bytes = readFileSync(join(dir, event.room + ".json.gz"));
    assert.equal(sha(bytes), event.sha256);
    const { rows } = JSON.parse(gunzipSync(bytes));
    assert.equal(rows.length, event.races);
    receipts[group].entries[event.room] = event.sha256;
    for (const r of rows) {
      const left = 660 + (r.maker % 2 === 0 ? 330 : 1280) + (r.maker % 3) * 38;
      const width =
        610 +
        ((r.profile * 137 + Math.floor(r.profile / 6)) % 7) * 30 -
        (manifest.arm === "minus120" ? 120 : manifest.arm === "minus60" ? 60 : 0);
      const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
      const seats = r.racers.map((p) => {
        const cables = (p.cables ?? []).map((c) => ({
          name: c[1],
          owner: c[2],
          start: c[5],
          end: c[6],
          forwardSteps: c[7],
          reverseSteps: c[8],
          eastInCreek:
            c[7] && !c[8] ? Math.max(0, Math.min(c[6], left + width) - Math.max(c[5], left)) : 0,
        }));
        return {
          finish: p.finish,
          assists: p.assists,
          used: p.used,
          waterTicks: p.waterTicks,
          rider: cables.some((c) => c.eastInCreek >= 120),
          cables,
          logSupport: p.logSupport,
        };
      });
      const close =
        seats.some((p) => p.rider && p.finish !== null && p.finish <= first + 120) &&
        seats.some((p) => !p.rider && p.finish !== null && p.finish <= first + 120);
      rounds[group].push({
        room: r.room,
        turn: r.maker + 1,
        censored: r.censored,
        ticks: r.ticks,
        first: Number.isFinite(first) ? first : null,
        close,
        seats,
        scores: r.scores,
      });
    }
  }
}
for (const [name, data] of [
  ["receipts", receipts],
  ["rounds", rounds],
]) {
  writeFileSync(join(output, name + ".json.gz"), gzipSync(JSON.stringify(data)), { flag: "wx" });
}
