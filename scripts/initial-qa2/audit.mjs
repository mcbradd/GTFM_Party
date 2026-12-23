import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";
import { draw } from "../level-analysis-demo-draw.mjs";
// Verify the new telemetry against the independent 7c6144c source at this checkout.
const [out, root, ...panels] = process.argv.slice(2);
const srv = await createServer({
  configFile: false,
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const load = (name) => srv.ssrLoadModule("/src/games/edition/" + name + ".ts");
const sha = (b) => createHash("sha256").update(b).digest("hex");
const read = (...x) => readFileSync(join(...x));
const json = (...x) => JSON.parse(read(...x));
const layouts = [
  [[728, 268], [["fixed tiny crate", 242, 300.75]], false, 0],
  [[805, 290], [], false, 0],
  [null, [["fixed tiny triggered bell", 228, Math.fround(306.8)]], true, 0],
  [null, [["left dragon", 620, 269]], false, 0],
  [0, [["fixed tiny crate", 250, 300.75]], false, 0],
  [[728, 268], [["fixed tiny crate", 242, 300.75]], false, 0],
];
// Optional diagnostics were added during discovery. Race-level scores must
// match in mixed arms. Running totals are recomputed from the actual sequence.
const normalize = (r) =>
  JSON.parse(
    JSON.stringify(r, (key, value) =>
      ["inlet", "bankUse", "totals", "walkEnd"].includes(key)
        ? undefined
        : value,
    ),
  );
const baseline = "6381dfd48f9ac21c5e9e6b5edb8a6e7e30537a95";
const match = (s, re) => Number(s.match(re)?.[1] ?? 0);
function expected(arm, generated, seed) {
  if (arm === "freight")
    arm = [0, 4, 5].includes(seed % 6) ? "wide16" : "control";
  const {
    base,
    mill,
    ledges,
    path,
    shelves,
    start,
    flag,
    generation,
    upperOffset,
  } = generated;
  const t = JSON.parse(
    JSON.stringify({
      base,
      mill,
      ledges,
      path,
      shelves,
      start,
      flag,
      generation,
      upperOffset,
    }),
  );
  const x = match(arm, /^start(75|105|165)$/),
    height = match(arm, /^(?:sill|wide)(16|32)$/),
    cap = match(arm, /^(?:cap|lip)(1|4|6|8|12)$/);
  assert(x || height || cap || arm === "control", arm);
  if (x) t.start.x = x;
  if (height || cap) {
    const left = cap ? 340 : arm.startsWith("wide") ? 280 : 290;
    t.path.solids.push({
      kind: "rock",
      attachmentPoint: "Single",
      rigidity: 10,
      x: left,
      width: cap || 340 - left,
      y: 320 - height - (arm === "lip12" ? 10 : 0),
      bottom: cap ? 344 : 320,
    });
  }
  return t;
}
try {
  const { generateTerrain } = await load("terrain"),
    { typingTime, typingSpeed } = await load("typing"),
    { randomRoll } = await load("raceChoices");
  const report = {};
  assert(panels.length, "Specify one or more completed discovery panels.");
  const scheduled = draw("discovery", 3, 9),
    previous = [48116, 47611, 48012, 42812];
  for (const panel of panels) {
    const dir = join(root, panel);
    const {
      revision,
      src,
      arm,
      rooms,
      censor,
      shore,
      measureWindow = 0,
    } = json(dir, "manifest.json");
    assert.equal(src, baseline);
    assert.equal(shore, true);
    assert([14400, 57600].includes(censor));
    assert(
      rooms.every(
        (room) => scheduled.includes(room) || previous.includes(room),
      ),
      panel,
    );
    if (panel === "control" || rooms.length === 21)
      assert.deepEqual(rooms, scheduled.slice(0, 21));
    if (rooms.length === 42) assert.deepEqual(rooms, scheduled.slice(21));
    if (panel.endsWith("-regression")) assert.deepEqual(rooms, previous);
    const journal = read(dir, "events.jsonl");
    const events = journal
      .toString()
      .trimEnd()
      .split(/\r?\n/)
      .map((x) => JSON.parse(x));
    const complete = events.pop();
    assert(complete.complete);
    assert.equal(complete.rooms, rooms.length);
    assert.deepEqual(events.map((e) => e.room).sort(), rooms.slice().sort());
    assert.equal(new Set(rooms).size, rooms.length);
    const data = {
      revision,
      arm,
      journal: sha(journal),
      rooms: rooms.length,
      censor,
      races: 0,
      censored: [],
      finishes: 0,
      ties: 0,
      after45: 0,
      draws: 0,
      submitted: 0,
      accepted: 0,
      near: 0,
      far: 0,
      pressure: 0,
      overhang: 0,
      graceToolSteps: 0,
      measureWindow,
      water: [0, 0, 0, 0],
      common: 0,
      altered: 0,
    };
    report[panel] = data;
    for (const event of events) {
      const { room } = event;
      const bytes = read(dir, room + ".json.gz");
      assert.equal(sha(bytes), event.sha256);
      const m = JSON.parse(gunzipSync(bytes));
      assert.equal(m.arm, arm);
      assert.equal(m.room, room);
      assert.equal(m.rows.length, event.races);
      const roll = randomRoll(room ^ 0x5495ab);
      const speeds = Array.from({ length: 6 }, () => typingSpeed(roll));
      const totals = Array(6).fill(0);
      assert(m.rows.length > 0 && m.rows.length <= 6);
      for (const [i, r] of m.rows.entries()) {
        const seed = 6 * room + i;
        data.races++;
        assert.equal(r.profile, seed);
        assert.equal(r.room, room);
        assert.equal(r.maker, i);
        assert.equal(r.racers.length, 6);
        assert(r.hash.startsWith("#race=7."));
        assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.slice(8))), [
          seed,
          ...layouts[i],
        ]);
        assert.equal(r.shore.near, 340);
        assert.equal(r.shore.far, 660);
        if (r.shore.walkEnd)
          assert.equal(
            r.shore.walkEnd,
            340 + match(arm, /^(?:cap|lip)(1|4|6|8|12)$/),
          );
        assert.deepEqual(
          r.geometry,
          expected(arm, generateTerrain(seed, 320, 320), seed),
        );
        if (arm === "freight") {
          const modified = [0, 4, 5].includes(i);
          data.altered += +modified;
          assert.equal(
            modified,
            layouts[i][1].some((a) => a[0] === "fixed tiny crate"),
          );
          if (!panel.endsWith("-long")) {
            let ref;
            if (modified) {
              if (previous.includes(room)) ref = "wide16-regression";
              else if (scheduled.slice(0, 21).includes(room)) ref = "wide16";
              else if ([8801, 23342, 30974].includes(room))
                ref = "wide16-pressure";
            } else
              ref = previous.includes(room)
                ? "control-regression"
                : scheduled.slice(0, 21).includes(room)
                  ? "control"
                  : "control-extra";
            if (ref) {
              const earlier = JSON.parse(
                gunzipSync(read(root, ref, room + ".json.gz")),
              ).rows[i];
              if (earlier) {
                assert.deepEqual(normalize(r), normalize(earlier));
                data.common++;
              }
            }
          }
        }
        assert.equal(r.wpm.length, 6);
        r.wpm.forEach((v, j) => {
          assert(Math.abs(v - speeds[j]) < 1e-10);
        });
        for (const d of r.draws) {
          const { seconds, corrections } = typingTime(
            d.phrase,
            speeds[d.seat],
            randomRoll(seed * 97 + d.tick * 13 + d.seat),
          );
          assert.equal(d.tick % 6, 0);
          assert.equal(corrections, d.corrections);
          assert.equal(
            d.due,
            d.tick + Math.ceil(seconds / Math.fround(1 / 120)),
          );
          if (d.submitted !== undefined) {
            assert.equal(d.submitted, Math.ceil(d.due / 6) * 6);
            data.submitted++;
          }
          if (d.accepted) {
            const p = d.placed;
            assert(p);
            assert(
              Number.isFinite(p.x) &&
                Number.isFinite(p.y) &&
                p.w > 0 &&
                p.h > 0,
            );
            if (p.fixed && p.x - p.w / 2 < 660) {
              assert.equal(d.pressure.length, 6);
              data.pressure++;
            }
            data.accepted++;
          } else assert.equal(d.placed, undefined);
          data.draws++;
        }
        if (r.censored) {
          assert.equal(r.ticks, censor);
          assert.equal(r.scores, null);
          assert.equal(r.totals, null);
          assert(r.racers.some((p) => p.finish === null));
          assert.equal(m.rows.length, i + 1);
          data.censored.push([
            room,
            i + 1,
            ...r.racers.flatMap((p, j) =>
              p.finish === null
                ? [[j + 1, ...p.at.map(Math.round), p.assists]]
                : [],
            ),
          ]);
        }
        for (const [seat, p] of r.racers.entries()) {
          assert.deepEqual(
            p.built,
            r.draws
              .filter((d) => d.seat === seat && d.accepted)
              .map((d) => d.placed.name),
          );
          assert.equal(p.assists, p.credits.at(-1)[1].length);
          assert.equal(p.credits[0][4], r.geometry.start.x);
          assert.equal(p.arrival?.[0], p.nearTick);
          if (p.nearTick) {
            assert(p.arrival[1] >= 340);
            data.near++;
          }
          if (p.farTick) {
            assert(p.farTick > p.nearTick);
            data.far++;
          }
          for (const [, x, y, g, tool] of p.overhang ?? []) {
            assert(x > 340 && x <= 352 && y > 280);
            data.overhang++;
            if (g && ["surf", "ferry"].includes(tool)) data.graceToolSteps++;
          }
          for (const [tick, x, y, g, role, oldCredit, newCredit] of p.bankUse ??
            []) {
            assert(
              x > 340 &&
                x <= Math.max(340 + measureWindow, r.shore.walkEnd ?? 340) &&
                y > 288,
            );
            assert(["surf", "ferry"].includes(role) && typeof g === "boolean");
            assert([0, 1].includes(newCredit - oldCredit));
            data.water[0]++;
            data.water[1] += +g;
            data.water[2] += newCredit - oldCredit;
            data.water[3] += g ? newCredit - oldCredit : 0;
            if (newCredit > oldCredit)
              assert(
                p.credits.some(
                  ([t, ids]) => tick === t && ids.length >= newCredit,
                ),
              );
            const frame = p.inlet?.find((t) => t[0] === tick);
            if (frame) {
              assert.deepEqual(frame.slice(1, 3), [x, y]);
              if (g) assert(frame[8] !== null && frame[8] <= 27);
            }
          }
          if (p.finish !== null) {
            assert(
              p.finish >= 1 &&
                p.finish <= r.ticks &&
                p.assists >= 3 &&
                p.farTick,
            );
            data.finishes++;
            data.after45 += Number(p.finish > 5400);
            data.ties += r.racers
              .slice(seat + 1)
              .filter((v) => v.finish === p.finish).length;
          }
          if (r.censored) continue;
          assert.notEqual(p.finish, null);
          totals[seat] +=
            r.racers.filter((q) => q.finish > p.finish).length +
            Number(i === seat);
          assert.equal(
            r.scores[seat],
            totals[seat] - (m.rows[i - 1]?.totals[seat] ?? 0),
          );
          assert.equal(r.totals[seat], totals[seat]);
        }
      }
      assert.equal(m.rows.at(-1).censored, event.censored);
      assert(m.rows.at(-1).censored || m.rows.length === 6);
    }
    console.log(
      panel,
      data.rooms,
      data.races,
      data.finishes,
      data.censored.length,
      data.water.join("/"),
      data.common,
    );
  }
  writeFileSync(
    out,
    "{\n" +
      Object.entries(report)
        .map(
          ([key, v]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(v),
        )
        .join(",\n") +
      "\n}\n",
  );
} finally {
  await srv.close();
}
