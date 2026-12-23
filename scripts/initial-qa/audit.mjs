import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";
// Invoke from the b2eb26d checkout to audit stored discovery rows against production geometry.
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
try {
  const { generateTerrain } = await load("terrain"),
    { millGrips } = await load("airspace");
  const { typingSpeed, typingTime } = await load("typing"),
    { randomRoll } = await load("raceChoices");
  const report = {};
  for (const panel of panels) {
    const dir = join(root, panel);
    const { revision, src, arm, rooms, censor } = json(dir, "manifest.json");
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
      src,
      arm,
      journal: sha(journal),
      rooms: rooms.length,
      races: 0,
      censored: [],
      finishes: 0,
      ties: 0,
      after45: 0,
      draws: 0,
      submitted: 0,
      accepted: 0,
      credit: 0,
      bankRight: 0,
      bankLeft: 0,
      stockAim: 0,
      changedFoot: 0,
      upperPairs: 0,
      closeRaces: 0,
      unclassified: 0,
      chosenLeft: 0,
      chosenRight: 0,
      secondMargin: 1e4,
      firstChalk: 0,
      firstLine: 0,
      firstHigh: 0,
      touches: 0,
      left: 0,
      right: 0,
      gap: 1e4,
      foundations: 1e4,
      bound: 1e4,
    };
    report[panel] = data;
    for (const event of events) {
      const { room } = event;
      assert(Number.isInteger(room) && room >= 0 && room < 65536);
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
        assert.deepEqual(JSON.parse(decodeURIComponent(r.hash.slice(8))), [
          seed,
          ...layouts[i],
        ]);
        r.wpm.forEach((v, j) => {
          assert(Math.abs(v - speeds[j]) < 1e-8);
        });
        const t = r.geometry,
          control = generateTerrain(seed, 320, 320);
        const caps = t.shelves.filter(
          (s) => s.kind === "mill" || s.kind === "viaduct",
        );
        const first = caps[0],
          top = caps.at(-1);
        assert.equal(caps.length, 7);
        assert.equal(first.y, -1);
        if (
          ["control", "landing", "center", "mirror"].includes(arm) ||
          /^(terrace|offset)/.test(arm)
        ) {
          // Independently derive the entire expected structure by translating the finished generator result.
          const change = Number(
            arm.match(/^(?:offset|terrace)([0-9]+)$/)?.[1] ?? 0,
          );
          const footing = arm === "landing" || arm.startsWith("terrace");
          for (const s of control.shelves.filter(
            (s) => s.kind === "mill" || s.kind === "viaduct",
          )) {
            if (footing && s.y === -1) {
              s.x -= (608 - s.width) / 2;
              s.width = 608;
              continue;
            }
            s.x += change;
            for (const b of s.bearings) {
              b.x += change;
              if (s.y === -1) {
                const old = b.foot;
                b.foot =
                  b.x - b.half < control.path.creek.right ? "bed" : "bank";
                b.floor = b.foot === "bed" ? 416 : 320;
                if (b.foot !== old) data.changedFoot++;
              }
            }
          }
          for (const ledge of control.ledges) {
            if (arm === "center") ledge.x += 2978 - control.flag.x;
            else if (arm === "mirror") ledge.x = 5956 - ledge.x - ledge.width;
            else ledge.x += change;
          }
          const summit = control.ledges.at(-1);
          control.flag.x = summit.x + summit.width / 2;
          for (const field of Object.keys(t))
            assert.deepEqual(t[field], control[field]);
        } else {
          const path = control.path,
            { creek, sections, solids } = path;
          const early = i % 2 === 0;
          const width = { narrow: 610, wide: 790, span730: 730, span760: 760 }[
            arm
          ];
          if (width) {
            const adjustment = creek.left + width - creek.right;
            creek.right += adjustment;
            sections[0].x += adjustment / 2;
            if (early) {
              sections[2].x += adjustment;
              solids[1].x += adjustment;
              solids[2].x += adjustment;
            } else {
              sections[1].x += adjustment;
              solids[0].x += adjustment;
            }
            for (const cap of control.shelves)
              for (const b of cap.bearings) {
                if (b.foot !== "bank" && b.foot !== "bed") continue;
                const under = (l, r) => b.x + b.half > l && b.x - b.half < r;
                const submerged =
                  under(340, 660) || under(creek.left, creek.right);
                b.foot = submerged ? "bed" : "bank";
                b.floor = submerged ? 416 : 320;
              }
          } else {
            assert(["near", "far"].includes(arm));
            const move = (early ? -32 : 34) * (arm === "near" ? -1 : 1);
            sections[1].x += move;
            solids[0].x += move;
          }
          for (const field of Object.keys(t))
            assert.deepEqual(t[field], control[field]);
        }
        const bounds = (s, lo, hi) => s.x >= lo && s.x + s.width <= hi;
        for (const [n, cap] of caps.entries()) {
          const b = cap.bearings[0];
          assert.equal(cap.x + cap.width / 2, b.x);
          assert(bounds(cap, -500, 3600));
          data.bound = Math.min(data.bound, 3600 - cap.x - cap.width);
          if (n) {
            const prior = caps[n - 1];
            assert.equal(b.floor, prior.y);
            const slack = Math.min(
              b.x - b.half - prior.x,
              prior.x + prior.width - b.x - b.half,
            );
            if (n === 1) data.secondMargin = Math.min(data.secondMargin, slack);
            assert(slack >= 0);
            data.foundations = Math.min(data.foundations, slack);
          }
        }
        for (const s of t.shelves)
          if (!caps.includes(s) && s.y >= -49 && s.y <= 47)
            data.gap = Math.min(data.gap, first.x - s.x - s.width);
        assert(data.gap > 0);
        for (const p of t.ledges) assert(bounds(p, top.x, top.x + top.width));
        const peak = t.ledges.at(-1);
        assert.equal(t.flag.x, peak.x + peak.width / 2);
        assert.equal(t.flag.y, peak.y - 54);
        const base = millGrips(t, 320);
        data.bankRight += +!!base.right;
        data.bankLeft += +!!base.left;
        data.stockAim += +!!Object.keys(millGrips(t, 320, { x: 3110, y: 296 }))
          .length;
        for (const cap of caps.slice(0, -1)) {
          const grips = millGrips(t, cap.y);
          assert(grips.right && grips.left);
          data.upperPairs++;
        }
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
          if (d.accepted) data.accepted++;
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
            i,
            r.racers.map((p) =>
              p.finish === null ? [p.at, p.assists, p.route[0]?.[5]] : p.finish,
            ),
          ]);
        }
        const quickest = Math.min(...r.racers.map((v) => v.finish ?? Infinity));
        const close = new Set();
        for (const [seat, p] of r.racers.entries()) {
          assert.equal(
            p.built.length,
            r.draws.filter((d) => d.seat === seat && d.accepted).length,
          );
          assert.equal(p.assists, p.credits.at(-1)[1].length);
          data.credit += p.assists;
          if (p.touch) data.touches++;
          const opener = p.route[0]?.[5];
          if (opener === "chalk") data.firstChalk++;
          else if (opener === "line") data.firstLine++;
          else if (opener) data.firstHigh++;
          let chosen;
          for (const c of p.climbs) {
            if (!c.landed) continue;
            const grips = millGrips(t, c.rested, { x: c.x, y: c.start });
            assert(
              c.pickup &&
                c.ready &&
                c.grip &&
                c.direction === 0 &&
                c.target.includes(c.landed.index),
            );
            assert(grips.left || grips.right);
            data[grips.left ? "left" : "right"]++;
            if (
              !chosen &&
              c.tick > p.route[0][0] &&
              c.lower.length === 1 &&
              c.target.length === 1 &&
              c.cleared &&
              !c.failed &&
              t.shelves[c.lower[0]].kind === "viaduct"
            ) {
              assert.equal(c.before, c.after + 1);
              assert.equal(c.hook.x, c.neutral.x);
              assert.equal(c.hook.y, c.neutral.y);
              chosen = grips.left ? "chosenLeft" : "chosenRight";
            }
          }
          if (chosen) {
            data[chosen]++;
            if (p.finish !== null && p.finish <= quickest + 120)
              close.add(chosen);
          } else data.unclassified++;
          if (p.finish !== null) {
            assert(p.finish >= 1 && p.finish <= r.ticks && p.assists >= 3);
            data.finishes++;
            data.after45 += Number(p.finish > 5400);
            data.ties += r.racers
              .slice(seat + 1)
              .filter((v) => v.finish === p.finish).length;
          }
          if (r.censored) continue;
          assert.notEqual(p.finish, null);
          const points =
            r.racers.filter((q) => q.finish > p.finish).length +
            Number(i === seat);
          totals[seat] += points;
          assert.equal(r.scores[seat], points);
          assert.equal(r.totals[seat], totals[seat]);
        }
        if (!r.censored && close.size === 2) data.closeRaces++;
      }
      assert(m.rows.at(-1).censored || m.rows.length === 6);
    }
    console.log(
      panel,
      data.rooms,
      data.races,
      data.finishes,
      data.censored.length,
      data.stockAim,
      data.left,
      data.right,
    );
    writeFileSync(out, JSON.stringify(report, null, 2));
  }
} finally {
  await srv.close();
}
