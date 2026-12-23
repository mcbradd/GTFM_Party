import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { classify } from "./piers.mjs";

const [root, out, ...groups] = process.argv.slice(2),
  summary = {},
  index6 = {};
for (const group of groups) {
  const ks = Array.from({ length: 7 }, () => ({
    rounds: 0,
    censored: 0,
    draws: 0,
    accepted: 0,
    postChecks: 0,
    bankSpans: 0,
    rides: 0,
    eastRides: 0,
    eastAcrossSecond: 0,
    eastDistance: 0,
    water: [0, 0],
    dry: [[], []],
  }));
  index6[group] = [];
  for (const file of readdirSync(join(root, group)).filter((f) => f.endsWith(".gz"))) {
    const { rows } = JSON.parse(gunzipSync(readFileSync(join(root, group, file))));
    for (const r of rows) {
      const k = (r.profile * 137 + Math.floor(r.profile / 6)) % 7,
        a = ks[k],
        creek = r.geometry.path.creek;
      a.rounds++;
      a.censored += Number(r.censored);
      const draws = r.draws.filter((d) => d.phrase === "long zip line");
      a.draws += draws.length;
      a.accepted += draws.filter((d) => d.accepted).length;
      for (const d of draws)
        if (d.attempt?.postCheck) {
          a.postChecks++;
          const p = d.attempt.postCheck.posts;
          if (p?.length === 2 && p[0].x <= creek.left && p[1].x >= creek.right) a.bankSpans++;
        }
      for (const p of r.racers) {
        for (let j = 0; j < 2; j++) a.water[j] += p.waterTicks[j];
        if (p.firstDry) a.dry[0].push(p.firstDry[0]);
        if (p.secondDry) a.dry[1].push(p.secondDry[0]);
        const rides = (p.cables ?? []).filter((c) => c[1] === "long zip line");
        a.rides += rides.length;
        a.eastRides += rides.filter((c) => c[6] > c[5] && c[7] > 0).length;
        for (const c of rides) {
          a.eastDistance += Math.max(0, c[6] - c[5]);
          if (c[7] > 0 && Math.min(c[6], creek.right) - Math.max(c[5], creek.left) >= 120)
            a.eastAcrossSecond++;
        }
      }
      if (k === 6)
        index6[group].push({
          room: r.room,
          turn: r.turn,
          censored: r.censored,
          creek,
          draws: draws.map((d) => ({
            seat: d.seat,
            tick: d.tick,
            submitted: d.submitted,
            x: d.x,
            y: d.y,
            accepted: d.accepted,
            placed: d.placed,
            attempt: d.attempt
              ? {
                  position: d.attempt.position,
                  velocity: d.attempt.velocity,
                  facing: d.attempt.facing,
                  target: d.attempt.target,
                  initial: d.attempt.initial,
                  reason: d.attempt.reason,
                  postCheck: d.attempt.postCheck,
                  tests: d.attempt.tests?.map((t) => ({
                    target: t.target,
                    w: t.w,
                    h: t.h,
                    below: t.below,
                    layer: t.layer,
                    cable: t.cable,
                  })),
                }
              : null,
          })),
          racers: r.racers.map((p, i) => ({
            seat: i + 1,
            finish: p.finish,
            side: classify(p, i, r.geometry),
            firstDry: p.firstDry,
            secondDry: p.secondDry,
            creekTick: p.creekTick,
            bankTick: p.bankTick,
            waterTicks: p.waterTicks,
            cables: (p.cables ?? []).filter((c) => c[1] === "long zip line"),
            supports: (p.supports ?? []).filter((s) => s[0] === "long zip line"),
            path: p.path?.filter((v) => v[1] >= r.shore.near - 300 && v[1] <= creek.right + 400),
          })),
        });
    }
  }
  const mean = (v) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : null);
  summary[group] = ks.map((a) => ({
    ...a,
    meanDry: a.dry.map(mean),
    dryCounts: a.dry.map((v) => v.length),
    dry: undefined,
  }));
}
writeFileSync(out + ".json", JSON.stringify(summary, null, 2));
writeFileSync(out + ".index6.json.gz", gzipSync(JSON.stringify(index6)));
