import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";

const [out, root, candidate] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = (b) => createHash("sha256").update(b).digest("hex");
const data = {
  src: git("rev-parse", "HEAD:src"),
  journals: {},
  rooms: 0,
  races: 0,
  ticks: 0,
  drafts: 0,
  allStarts: 0,
  landings: {},
  overlaps: {},
  bankComparisons: 0,
  gripBoundaries: 0,
  casts: 0,
  leftBlocked: 0,
};
const read = (d, n) => readFileSync(join(root, d, n));
function loadPanel(name) {
  const manifest = JSON.parse(read(name, "manifest.json"));
  const journal = read(name, "events.jsonl");
  data.journals[name] = sha(journal);
  const rows = journal
    .toString()
    .trim()
    .split(/\r?\n/)
    .map((r) => JSON.parse(r));
  const terminal = rows.pop();
  assert.equal(terminal.complete, true);
  assert.equal(terminal.rooms, manifest.rooms.length);
  assert.deepEqual(
    rows.map((r) => r.room).sort(),
    manifest.rooms.slice().sort(),
  );
  return {
    manifest,
    read(room) {
      const bytes = read(name, room + ".json.gz");
      assert.equal(sha(bytes), rows.find((e) => e.room === room).sha256);
      return JSON.parse(gunzipSync(bytes)).rows;
    },
  };
}
const rot = loadPanel("rotation"),
  old = loadPanel("control"),
  built = loadPanel(candidate);
assert.equal(built.manifest.src, data.src);
assert.equal(built.manifest.arm, "control");
assert.deepEqual(rot.manifest.rooms, built.manifest.rooms);
assert.equal(rot.manifest.rooms.length, 21);
const s = await createServer({
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  await R.init();
  const { generateTerrain } = await s.ssrLoadModule(
    "/src/games/edition/terrain.ts",
  );
  const { airspace, millGrips, anchor, hasGrip } = await s.ssrLoadModule(
    "/src/games/edition/airspace.ts",
  );
  const { ceiling } = await s.ssrLoadModule("/src/games/edition/collapse.ts");
  function check(seed, legacy) {
    const next = generateTerrain(seed, 320, 320),
      prev = generateTerrain(seed, 320, 320, undefined, true, 6);
    const d = [0, 92, 116][(Math.floor(seed / 6) + seed) % 3];
    assert.equal(next.generation, 7);
    assert.equal(next.upperOffset, d);
    assert.equal(prev.upperOffset, 0);
    assert.equal(prev.generation, 6);
    if (legacy)
      for (const k of Object.keys(legacy)) assert.deepEqual(prev[k], legacy[k]);
    data.overlaps[d] ??= {
      profiles: 0,
      bearing: 1e4,
      adjacent: 1e4,
      sky: 1e4,
      floor: 1e4,
      outer: 1e4,
    };
    const metrics = data.overlaps[d];
    metrics.profiles++;
    const caps = next.shelves.filter(
      (p) => p.kind === "mill" || p.kind === "viaduct",
    );
    assert.equal(caps.length, 7);
    const first = caps[0],
      last = caps.at(-1);
    assert.deepEqual([first.x, first.y, first.width], [2674, -1, 608]);
    assert.deepEqual(next.path, prev.path);
    assert.deepEqual(next.start, prev.start);
    assert.equal(next.mill, 2760);
    assert.equal(next.base, prev.base);
    assert.deepEqual(next.flag, { ...prev.flag, x: prev.flag.x + d });
    assert.deepEqual(
      next.ledges,
      prev.ledges.map((l) => ({ ...l, x: l.x + d })),
    );
    assert.equal(next.shelves.length, prev.shelves.length);
    for (const [n, l] of next.shelves.entries()) {
      const prior = prev.shelves[n];
      if (l === first) {
        assert.deepEqual(l, { ...prior, x: prior.x - 120, width: 608 });
      } else if (caps.includes(l))
        assert.deepEqual(l, {
          ...prior,
          x: prior.x + d,
          bearings: prior.bearings.map((b) => ({ ...b, x: b.x + d })),
        });
      else {
        assert.deepEqual(prior, l);
        if (l.y >= -49 && l.y <= 47)
          metrics.adjacent = Math.min(
            metrics.adjacent,
            first.x - l.x - l.width,
          );
      }
    }
    for (const l of next.ledges) {
      metrics.floor = Math.min(
        metrics.floor,
        l.x - last.x,
        last.x + last.width - l.x - l.width,
      );
      metrics.sky = Math.min(metrics.sky, l.y - 66 - ceiling);
    }
    const bank = millGrips(next, 320);
    assert.deepEqual(bank, millGrips(prev, 320));
    assert.equal(bank.right, 3110);
    if (!bank.left) data.leftBlocked++;
    if (seed === 11) assert.equal(bank.left, undefined);
    for (const x of [2846, 3110])
      for (let step = -15; step <= 15; step++) {
        const pos = { x: x + step, y: 296 };
        assert.deepEqual(millGrips(next, 320, pos), millGrips(prev, 320, pos));
        data.bankComparisons++;
      }
    const sky = airspace(next, { left: -500, right: 3600 }, 320, 376);
    for (const [n, cap] of caps.entries()) {
      const b = cap.bearings[0];
      const x = n === 0 ? 2978 : 2978 + d;
      assert.equal(x, b.x);
      metrics.outer = Math.min(metrics.outer, 3600 - cap.x - cap.width);
      if (n) {
        const floor = caps[n - 1];
        assert.equal(b.floor, floor.y);
        const span = Math.min(
          x - b.half - floor.x,
          floor.x + floor.width - x - b.half,
        );
        assert(span >= 4);
        if (n === 1) metrics.bearing = Math.min(metrics.bearing, span);
        assert.deepEqual(millGrips(next, floor.y), {
          left: x - 132,
          right: x + 132,
        });
        for (const side of [-1, 1])
          for (const delta of [-15, -14, 0, 14, 15]) {
            const point = { x: x + 132 * side + delta, y: floor.y - 24 };
            const hook = anchor(next, point, 0);
            assert.equal(hook.y + 24, cap.y);
            assert.equal(hasGrip(next, point, hook), Math.abs(delta) <= 14);
            data.gripBoundaries++;
          }
      }
      const ray = (from, to) => sky.castLine(from, to, [], false, 1 / 120);
      const y = cap.y,
        depth = y === -1126 ? 222 : 96;
      const hit = ray({ x, y: y + 255 }, { x, y: y - 5 });
      assert(hit);
      assert.equal(hit.top.y, y);
      assert(Math.abs(hit.point.y - y - depth) < 0.01);
      assert.equal(ray({ x, y: y + 250 }, { x, y: y + depth + 3 }), undefined);
      for (const edge of [cap.x + 1, cap.x + cap.width - 1]) {
        const toe = ray({ x: edge, y: y + 60 }, { x: edge, y: y - 1 });
        assert.equal(toe.top.y, y);
        assert(Math.abs(toe.point.y - y - 48) < 0.01);
      }
      data.casts += 4;
    }
    for (const v of Object.values(metrics)) assert(v > 0);
    return { d, next, caps };
  }
  check(11);
  for (const room of rot.manifest.rooms) {
    data.rooms++;
    const previous = old.read(room),
      reference = rot.read(room),
      rows = built.read(room);
    assert.equal(rows.length, 6);
    let alignments = new Set();
    for (const [m, row] of rows.entries()) {
      const seed = room * 6 + m;
      assert.equal(row.profile, seed);
      assert.equal(row.maker, m);
      const { d, next, caps } = check(seed, previous[m].geometry);
      assert.equal(row.geometry.generation, 7);
      assert.equal(row.geometry.upperOffset, d);
      alignments.add([d, m % 2].join());
      for (const k of Object.keys(row.geometry))
        assert.deepEqual(row.geometry[k], next[k]);
      assert(row.hash.startsWith("#race=7."));
      assert(reference[m].hash.startsWith("#race=6."));
      const normalized = structuredClone(row);
      delete normalized.geometry.generation;
      delete normalized.geometry.upperOffset;
      normalized.hash = normalized.hash.replace("#race=7.", "#race=6.");
      assert.deepEqual(normalized, reference[m]);
      data.races++;
      data.ticks += row.ticks;
      data.drafts += row.draws.length;
      for (const [seat, p] of row.racers.entries()) {
        data.allStarts++;
        assert(p.finish > 0);
        for (const c of p.climbs) {
          assert.equal(c.seat, seat);
          assert(
            c.cleared &&
              c.landed &&
              c.ready &&
              c.pickup &&
              c.grip &&
              c.direction === 0 &&
              !c.failed,
          );
          assert.equal(c.before, c.after + 1);
          assert.deepEqual(c.neutral, c.hook);
          assert.equal(c.target.length, 1);
          assert.equal(c.target[0], c.landed.index);
          const target = next.shelves[c.landed.index];
          const index = caps.indexOf(target);
          assert(index > 0);
          const floor = caps[index - 1];
          assert.equal(c.rested, floor.y);
          assert.equal(c.landed.y, target.y);
          const grips = millGrips(next, c.rested, { x: c.x, y: c.start });
          const face = grips.left ? "left" : grips.right ? "right" : null;
          assert(face);
          data.landings[d] ??= Array.from(
            { length: 6 },
            () => ({ left: 0, right: 0 }),
          );
          const counts = data.landings[d];
          counts[index - 1][face]++;
        }
      }
    }
    assert.equal(alignments.size, 6);
  }
  for (const floors of Object.values(data.landings))
    for (const f of floors) assert(f.left && f.right);
  console.log(data.rooms, data.races, data.allStarts, data.overlaps);
  writeFileSync(join(out, "candidate.json"), JSON.stringify(data, null, 2));
} finally {
  await s.close();
}
