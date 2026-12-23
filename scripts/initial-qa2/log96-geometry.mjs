import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

// Keep path resolution after the archive reader.

import { join } from "node:path";

const root = process.argv[2],
  out = process.argv[3];
const load = (arm, file) => JSON.parse(gunzipSync(readFileSync(join(root, arm, file))));
const summary = {
  profiles: 0,
  upstream: 0,
  downstream: 0,
  overhang: 0,
  shelfIntersections: [],
  solidIntersections: [],
  rooms: [],
};
for (const file of readdirSync(join(root, "log96support"))
  .filter((f) => f.endsWith(".json.gz"))
  .sort()) {
  const a = load("log96support", file),
    b = load("log96toward", file),
    c = load(a.room === 20535 ? "control" : "named", file);
  assert.equal(a.rows.length, b.rows.length);
  const room = {
    room: a.room,
    completed: a.rows.length === 6,
    controlCompleted: c.rows.length === 6,
    contacts: [],
  };
  for (let i = 0; i < a.rows.length; i++) {
    const r = a.rows[i],
      old = b.rows[i],
      p = r.geometry.path,
      log = p.solids[0],
      creek = p.creek;
    assert.deepEqual(r.geometry, old.geometry);
    assert.deepEqual(
      r.racers.map((q) => q.finish),
      old.racers.map((q) => q.finish),
    );
    assert.deepEqual(r.scores, old.scores);
    assert.equal(log.width, 132);
    assert.equal(log.y, 274);
    assert.equal(log.bottom, 320);
    summary.profiles++;
    const upstream = log.x + 66 === creek.left - 48;
    if (upstream) {
      summary.upstream++;
      summary.overhang++;
      assert.equal(log.x + 132 - creek.left, 18);
    } else {
      summary.downstream++;
      assert.equal(log.x - creek.right, 14);
    }
    for (const s of r.geometry.shelves)
      if (log.x < s.x + s.width && log.x + 132 > s.x && s.y < 320 && s.y + 12 > 274)
        summary.shelfIntersections.push([a.room, i, s.kind]);
    for (const s of p.solids.slice(1))
      if (log.x < s.x + s.width && log.x + 132 > s.x && s.y < 320 && s.bottom > 274)
        summary.solidIntersections.push([a.room, i, s.kind]);
    for (const [seat, q] of r.racers.entries())
      if (q.logSupport)
        room.contacts.push({
          turn: i + 1,
          seat: seat + 1,
          ...q.logSupport,
          credits: q.credits,
          finish: q.finish,
          third: q.third,
        });
  }
  summary.rooms.push(room);
}
for (const room of summary.rooms)
  room.contacts = room.contacts.map((c) => [
    c.turn,
    c.seat,
    c.first,
    c.last,
    c.ticks,
    c.startX,
    c.endX,
    c.credits,
    c.finish,
    c.third ?? null,
  ]);
const rooms = summary.rooms;
delete summary.rooms;
writeFileSync(
  out,
  JSON.stringify(
    {
      ...summary,
      contactColumns: [
        "turn",
        "seat",
        "first",
        "last",
        "ticks",
        "startX",
        "endX",
        "credits",
        "finish",
        "third",
      ],
    },
    null,
    2,
  ).slice(0, -2) +
    ',\n  "rooms": [\n' +
    rooms
      .map(
        (r) =>
          `    {"room":${r.room},"completed":${r.completed},"controlCompleted":${r.controlCompleted},"contacts":[\n${r.contacts.map((c) => "      " + JSON.stringify(c)).join(",\n")}\n    ]}`,
      )
      .join(",\n") +
    "\n  ]\n}\n",
);
