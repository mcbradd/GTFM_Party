import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Preserve the original import order when resolving archived room traces.

import { join } from "node:path";

const [root, out] = process.argv.slice(2);
const read = (group, room) =>
  JSON.parse(gunzipSync(readFileSync(join(root, group, room + ".json.gz"))));
let rounds = 0,
  qualifying = 0;
const stalls = [],
  pairs = [];
for (const file of readdirSync(join(root, "candidateFresh")).filter((f) =>
  f.endsWith(".json.gz"),
)) {
  const room = Number(file.split(".")[0]),
    a = read("candidateFresh", room),
    b = read("liveFresh", room);
  for (const row of a.rows) {
    rounds++;
    const { left, right } = row.geometry.path.creek;
    const riders = new Set();
    for (const [i, p] of row.racers.entries())
      for (const c of p.cables ?? []) {
        const distance =
          c[7] > 0 && !c[8] ? Math.max(0, Math.min(c[6], right) - Math.max(c[5], left)) : 0;
        if (distance >= 120) {
          riders.add(i);
          const d = row.draws
            .filter(
              (d) =>
                d.accepted &&
                d.seat === c[2] &&
                d.placed?.name === c[1] &&
                d.submitted <= c[0] &&
                Math.abs(d.placed.x - c[5]) <= d.placed.w / 2,
            )
            .at(-1);
          assert(d);
          const p = d.placed,
            half = p.w / 2 - 10;
          for (const x of [p.x - half, p.x + half]) {
            const floors = [
              ...row.geometry.path.solids,
              ...row.geometry.shelves,
              ...row.geometry.ledges,
            ]
              .filter((s) => x >= s.x && x <= s.x + s.width)
              .map((s) => s.y);
            if (x <= left || x >= right) floors.push(320);
            assert(
              floors.some((y) => y - p.y >= 64 && y - p.y <= 112),
              JSON.stringify({ room, turn: row.turn, x, p }),
            );
          }
        }
      }
    const first = Math.min(...row.racers.map((p) => p.finish ?? Infinity));
    const close = row.racers
      .map((p, i) => (p.finish != null && p.finish <= first + 120 ? i : -1))
      .filter((i) => i >= 0);
    if (!row.censored && close.some((i) => riders.has(i)) && close.some((i) => !riders.has(i))) {
      qualifying++;
      pairs.push([room, row.turn, [...riders].map((i) => i + 1), close.map((i) => i + 1)]);
    }
    if (!row.censored) continue;
    const old = b.rows.find((r) => r.turn === row.turn);
    const stranded = row.racers.flatMap((p, i) =>
      p.finish != null
        ? []
        : [
            {
              seat: i + 1,
              assists: p.assists,
              used: p.used,
              credits: p.credits,
              at: p.at,
              pathTail: p.path?.slice(-2),
              draws: row.draws
                .filter((d) => d.seat === i)
                .map((d) => ({
                  phrase: d.phrase,
                  accepted: d.accepted,
                  reason: d.attempt?.reason,
                  conflicts: d.attempt?.conflicts,
                })),
            },
          ],
    );
    stalls.push({
      room,
      turn: row.turn,
      ticks: row.ticks,
      liveFinish: old?.racers.map((p) => p.finish),
      stranded,
    });
  }
}
assert(stalls.length > 0);
writeFileSync(out, JSON.stringify({ rounds, qualifying, pairs, stalls }, null, 2) + "\n");
