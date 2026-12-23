import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep path resolution after the archive reader.

import { join } from "node:path";

const [root, out] = process.argv.slice(2),
  dir = join(root, "minus120"),
  records = [];
for (const file of readdirSync(dir)
  .filter((x) => x.endsWith(".json.gz"))
  .sort()) {
  const data = JSON.parse(gunzipSync(readFileSync(join(dir, file))));
  for (const row of data.rows) {
    const creek = row.geometry.path.creek;
    for (const [seat, r] of row.racers.entries())
      for (const c of r.cables ?? []) {
        const [tick, name, owner, p0, p1, x0, x1, forward, reverse] = c;
        const within = Math.max(0, Math.min(creek.right, x1) - Math.max(creek.left, x0));
        if (within < 120 || p1 <= p0) continue;
        const matches = row.draws.filter(
          (d) =>
            d.accepted &&
            d.seat === owner &&
            d.submitted <= tick &&
            d.placed?.name === name &&
            Math.abs(d.placed.x - x0) <= d.placed.w / 2,
        );
        assert(matches.length);
        const d = matches.at(-1),
          p = d.placed,
          half = p.w / 2 - 10;
        const surfaces = [
          ...row.geometry.path.solids,
          ...row.geometry.shelves,
          ...row.geometry.ledges,
        ];
        const posts = [p.x - half, p.x + half].map((x) => {
          const candidates = surfaces
            .filter((s) => x >= s.x && x <= s.x + s.width && s.y - p.y >= 64 && s.y - p.y <= 112)
            .map((s) => [s.kind ?? "ledge", s.y]);
          if (x <= creek.left || x >= creek.right) candidates.push(["bank", creek.floor - 96]);
          const valid = candidates.filter((s) => s[1] - p.y >= 64 && s[1] - p.y <= 112);
          assert(
            valid.length,
            JSON.stringify({ room: data.room, turn: row.maker, x, p, creek, candidates }),
          );
          return [x, valid];
        });
        const first = Math.min(...row.racers.map((q) => q.finish ?? Infinity));
        const closeNonRiders = row.racers.flatMap((q, j) =>
          j !== seat &&
          !(q.cables ?? []).some((v) => v[6] - v[5] >= 120) &&
          q.finish != null &&
          q.finish - first <= 120
            ? [j + 1]
            : [],
        );
        records.push({
          room: data.room,
          turn: row.maker + 1,
          seat: seat + 1,
          owner: owner + 1,
          tick,
          center: [p.x, p.y],
          creek: [creek.left, creek.right],
          posts,
          within,
          finish: r.finish,
          first,
          closeNonRiders,
          forward,
          reverse,
        });
      }
  }
}
writeFileSync(out, JSON.stringify({ records }, null, 2) + "\n");
