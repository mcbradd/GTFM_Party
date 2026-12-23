import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, base, trial, output] = process.argv.slice(2);
assert(root && base && trial && output);
function load(group) {
  const rooms = new Map();
  for (const f of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { room, rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, f))));
    rooms.set(room, rows);
  }
  return rooms;
}
const a = load(base),
  b = load(trial),
  details = [],
  changes = [];
assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort());
const sideStats = () => ({ log: 0, starts: 0, firsts: 0, landingTicks: 0, finishTicks: 0 });
const stats = () => ({
  starts: { left: 0, right: 0, other: 0 },
  firstTies: 0,
  log: 0,
  bySide: { left: sideStats(), right: sideStats() },
  both: 0,
});
const access = [stats(), stats()];
let gain = 0,
  loss = 0,
  common = 0,
  leaderLate120 = 0,
  leaderLate360 = 0,
  cutoffLost = 0,
  gainNeedsLaterCutoff = 0;
function describe(r) {
  const first = Math.min(...r.racers.map((p) => p.finish ?? Infinity));
  const sides = r.racers.map((p, i) => classify(p, i, r.geometry) ?? "other");
  const finish = r.racers.map((p) => p.finish);
  const close = (cut = first + 120) =>
    ["left", "right"].every((side) =>
      sides.some((s, i) => s === side && finish[i] !== null && finish[i] <= cut),
    );
  return {
    first,
    last: Math.max(...finish.map((x) => x ?? 0)),
    sides,
    finish,
    close: close(),
    closeAt: close,
  };
}
for (const [room, ar] of a)
  for (let t = 0; t < 6; t++) {
    const x = ar[t],
      y = b.get(room)[t];
    if (!x || !y || x.censored || y.censored) continue;
    const u = describe(x),
      v = describe(y);
    common++;
    for (const [j, r] of [x, y].entries()) {
      const d = [u, v][j],
        s = access[j];
      s.firstTies += Number(d.finish.filter((f) => f === d.first).length > 1);
      s.both += Number(d.sides.includes("left") && d.sides.includes("right"));
      for (const [i, p] of r.racers.entries()) {
        const side = d.sides[i];
        s.starts[side]++;
        s.log += Number(!!p.logSupport);
        if (s.bySide[side]) {
          const z = s.bySide[side];
          z.starts++;
          z.log += Number(!!p.logSupport);
          if (p.finish === d.first) z.firsts += 1 / d.finish.filter((f) => f === d.first).length;
          z.finishTicks += p.finish ?? 0;
          const launch = p.climbs.find(
            (c) => p.route[0] && c.tick > p.route[0][0] && c.before - c.after === 1,
          );
          z.landingTicks += launch?.landed?.tick ?? 0;
        }
      }
    }
    gain += Number(v.close && !u.close);
    loss += Number(u.close && !v.close);
    const d = v.first - u.first;
    leaderLate120 += Number(d >= 120);
    leaderLate360 += Number(d >= 360);
    cutoffLost += Number(v.close && !v.closeAt(u.first + 120));
    gainNeedsLaterCutoff += Number(v.close && !u.close && !v.closeAt(u.first + 120));
    const brief = (d) => ({
      first: d.first,
      last: d.last,
      sides: d.sides,
      finish: d.finish,
      close: d.close,
    });
    if (u.close !== v.close || d >= 120 || (v.close && !v.closeAt(u.first + 120)))
      changes.push({
        room,
        turn: t + 1,
        leaderDelay: d,
        live: brief(u),
        trial: brief(v),
        trialAtLiveCutoff: v.closeAt(u.first + 120),
      });
    for (let i = 0; i < 6; i++)
      if (y.racers[i].finish - x.racers[i].finish >= 360) {
        details.push({
          room,
          turn: t + 1,
          seat: i + 1,
          delay: y.racers[i].finish - x.racers[i].finish,
          live: x.racers[i],
          trial: y.racers[i],
          liveDraws: x.draws,
          trialDraws: y.draws,
        });
      }
  }
writeFileSync(
  output,
  JSON.stringify(
    {
      common,
      gain,
      loss,
      leaderLate120,
      leaderLate360,
      cutoffLost,
      gainNeedsLaterCutoff,
      access,
      changes,
      severe: details.map(({ room, turn, seat, delay }) => ({ room, turn, seat, delay })),
    },
    null,
    2,
  ),
);
writeFileSync(output + ".paths.json.gz", gzipSync(JSON.stringify(details)));
