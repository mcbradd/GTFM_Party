// Cases specified in the signed loop 02 design, always with five active rivals.
// Re-run both clocks or extend affected races from a paired panel.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { verify } from "./analysis.mjs";
import { observeSupply, scenario } from "./approach.mjs";
import { startBrowser } from "./instrument.mjs";
import { observePiers } from "./piers.mjs";

const [out, sha, port = "4546", requested, mode = "losses"] = process.argv.slice(2);
const rise = requested === "rise";
const report = rise ? undefined : requested;
assert(["losses", "misses"].includes(mode));
if (mode === "misses") assert(report);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const revision = git("rev-parse", sha);
const source = git("rev-parse", "HEAD:src");
assert.equal(source, git("rev-parse", revision + ":src"));
assert.equal(git("status", "--porcelain", "--", "src", "package-lock.json", "vite.config.ts"), "");
const controls = rise
  ? [
      // Same generated geometry, accepted supply positions and objectives as
      // discovery. Record the actual six ordinary policies, not pilot steering.
      [301712, 2],
      [81603, 22, 3080, 175],
      [140843, 7, 3108, 237],
      [147731, 50, 3088, 52],
      [240279, 44, 3116, 78],
      [91918, 53, 3116, 52],
      [185536, 53, 3116, 52],
    ]
  : [
      [103175],
      [192467],
      [280874, 4],
      [134267, 2],
      [280827, 4],
      [344513],
      [351671],
      [367535],
      [42761],
    ];
const queue = [];
if (report) {
  const data = JSON.parse(gunzipSync(readFileSync(join(report, "45-supplies.json.gz"))));
  const meta = JSON.parse(readFileSync(join(report, "45-supplies.json"), "utf8"));
  assert.equal(meta.to, revision);
  for (const rows of Object.values(Object.groupBy(data, (r) => r.id.slice(0, 2).join("-")))) {
    const affected = (s) =>
      s.lost ||
      (s.a.received && !s.b.received) ||
      (s.a.credited >= 3 && s.b.credited < 3) ||
      (mode === "misses" && !s.b.completed);
    if (!rows.some((r) => r.seats.some(affected))) continue;
    const {
      id: [profile, block],
      recipe,
    } = rows[0];
    queue.push({ profile, block, recipe, check: rows });
  }
} else
  for (const [profile, recipe, bag, y] of controls)
    for (const block of [0, 1]) queue.push({ profile, block, recipe, bag, y });
assert(queue.length);
mkdirSync(out);
const evidence = [],
  hashes = {};
const save = (name, data) => {
  hashes[name] = createHash("sha256").update(data).digest("hex");
  writeFileSync(join(out, name), data, { flag: "wx" });
};
const host = await startBrowser(Number(port), (s, id) => {
  const pier = observePiers(s, id);
  const normal = observeSupply(pier ?? s, id) ?? pier;
  if (rise && id.endsWith("/edition/river.ts")) {
    const key = "r.rested = landing?.y ?? bank;";
    assert.equal(normal.split(key).length, 2);
    return normal.replace(
      key,
      key +
        `
      if (r.trace?.launch && !r.trace.landed && landing)
        r.trace.landed = [raceTick, terrain.shelves.indexOf(landing), x, r.rested];
    `,
    );
  }
  if (rise && id.endsWith("/edition/party.ts")) {
    const key = "s.direction = direction;\n        return move;";
    assert.equal(normal.split(key).length, 2);
    // Post-controller request and actual applied host axis before movement.
    // Only count the bag window, not subsequent lane steering after contact.
    const mark = "if (r.typing) t.typing++;";
    assert.equal(normal.split(mark).length, 2);
    return normal
      .replace(
        key,
        `
      const observerRunner = scene.racers[s.i], traced = observerRunner.trace;
      if (traced?.launch && !traced.touch && !traced.landed &&
          traced.route.length === 1 && (observerRunner.rising || observerRunner.tether)) {
        const input = traced.axis ??= [];
        if (input.at(-1)?.[1] !== move.direction) input.push([ticks + 1, move.direction]);
      }
    ` + key,
      )
      .replace(
        mark,
        `
      if (r.firstAscent && !t.window?.end) {
        const {tick,tool,first,direction,neutral,stop,end} = r.firstAscent;
        t.window = {tick,tool,first,direction,neutral,stop,end};
      }
    ` + mark,
      );
  }
  if (mode !== "misses" || !id.endsWith("/edition/party.ts")) return normal;
  const key = "const seek = approachChalk(scene, s.i, mill, ticks + 1, s);";
  assert.equal(normal.split(key).length, 2);
  return normal.replace(
    key,
    key +
      `
    if (seek) {
      const attempt = mill.pursuits.get(mill.pursuing);
      if (!attempt || attempt.steps > 480 || ticks + 1 - attempt.first >= 1200)
        throw Error("Out of budget");
      const seen = r.trace.pursuits ??= {};
      const count = (seen[attempt.first]?.steps ?? 0) + 1;
      if (count !== attempt.steps) throw Error("Missing intervention");
      seen[attempt.first] = {...attempt,last:ticks+1};
    }
  `,
  );
});
try {
  for (const seconds of report ? [120] : [45, 120]) {
    const order = [...queue];
    await Promise.all(
      Array.from({ length: Math.min(order.length, report || rise ? 2 : 8) }, async () => {
        const w = await host.worker(seconds);
        while (order.length) {
          const { profile, block, recipe, bag, y, check } = order.shift();
          const room = Math.floor(profile / 6),
            layout = profile % 6;
          const task = { profile, room, layout, block, arm: "base" };
          if (recipe != null) Object.assign(task, { recipe, site: scenario(profile, recipe) });
          if (bag) task.site = { stone: 3170, bag, y };
          const rows = await w.match(task);
          verify(rows, task, seconds * 120);
          for (const r of rows) {
            assert(r.approach.every((a) => a === 0));
            const old = check?.find((s) => s.id[2] === r.maker);
            const racers = r.racers.map((p, i) => {
              if (check) {
                const q = old.seats[i].b;
                const prefix = (t) => (t != null && t <= 5400 ? t : undefined);
                assert.equal(prefix(p.chalkTick), q.touch);
                assert.equal(prefix(p.route[0]?.[0]), q.launch);
                assert.equal(prefix(p.finish) ?? null, q.finish);
              }
              const beats = r.racers.filter(
                (t) => (t.finish ?? Infinity) > (p.finish ?? Infinity),
              ).length;
              assert.equal(beats + (r.maker === i ? (p.finish ? 1 : -5) : 0), r.scores[i]);
              return {
                i,
                bag: p.firstBag,
                touch: p.touch,
                pursuits: p.pursuits,
                launch: p.route[0],
                ...(rise && {
                  position: p.launch,
                  axis: p.axis,
                  window: p.window,
                  landed: p.landed,
                }),
                funded: p.chalk,
                top: p.roof,
                used: p.used,
                credits: p.assists,
                finish: p.finish,
                beats,
                score: r.scores[i],
              };
            });
            evidence.push({
              profile,
              block,
              recipe,
              seconds,
              maker: r.maker,
              hash: r.hash,
              wpm: r.wpm,
              racers,
              totals: r.totals,
            });
          }
          save(
            [profile, block, seconds].join("-") + ".json.gz",
            gzipSync(JSON.stringify({ task, rows })),
          );
        }
        await w.close();
      }),
    );
  }
} finally {
  await host.close();
}
evidence.sort(
  (a, b) =>
    a.profile - b.profile || a.block - b.block || a.maker - b.maker || a.seconds - b.seconds,
);
if (!report) {
  for (let i = 0; i < evidence.length; i += 2) {
    const a = evidence[i],
      b = evidence[i + 1];
    assert.equal(a.hash, b.hash);
    assert.equal(a.maker, b.maker);
    assert.deepEqual(a.wpm, b.wpm);
    a.racers.forEach((p, j) => {
      const q = b.racers[j];
      assert.equal(p.finish, (q.finish ?? Infinity) > 5400 ? null : q.finish);
      assert.deepEqual(p.touch, q.touch?.[0] > 5400 ? undefined : q.touch);
    });
  }
}
save("cases.json.gz", gzipSync(JSON.stringify(evidence)));
save(
  "complete.json",
  JSON.stringify(
    { revision, source, report, mode: rise ? "rise" : mode, races: evidence.length, hashes },
    null,
    2,
  ),
);
console.log(revision, source, evidence.length);
