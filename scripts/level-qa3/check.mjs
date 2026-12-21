import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { readFileSync as read, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validate } from "../level-qa2/observe.mjs";

const root = process.argv[2] ?? "test-results/p3";
const release = "d6dc3c67c32346b092ec132a77dd0fcaa4b96c50";
const candidate = process.argv[3] ?? "fe5c0c5bf6017ae9e4efaf0c8a2922bff2fc5004";
const previous = process.argv[4];
function file(rev, name) {
  return join(root, rev.slice(0, 8), name);
}
const readJSON = (name) => JSON.parse(read(file(candidate, name)));
const races = {};
function load(rev, name) {
  const r = JSON.parse(gunzipSync(read(file(rev, name + ".json.gz"))));
  assert.equal(r.source, rev);
  const p = r.player;
  validate(p);
  validate(r.host);
  assert(p.compared >= Math.max(...p.finish) + 1);
  const q = r.extra.tape[1];
  if (p.finish[1]) {
    assert(p.used.length >= 3);
    assert.equal(p.contact[2], 6);
    assert(
      p.launches.some(
        ([t, n, , , d]) => n === "climbing chalk" && d < 6 && t > p.contact[0],
      ),
    );
  }
  const edges = p.rows
    .filter(
      ([t], i, a) => t >= q.f - 45 && t <= q.l && a[i - 1]?.[1] !== a[i][1],
    )
    .map((a) => a.slice(0, 2));
  races[(rev === release ? "parent-" : "") + name] = {
    first: p.launches[0],
    contact: p.contact?.[0] ?? null,
    spent: p.launches.filter((a) => a[1] === "climbing chalk").map((a) => a[0]),
    used: p.used,
    edges,
    finish: p.finish,
    scores: p.totals,
    samples: p.compared,
  };
  return r;
}
const old = load(release, "baseline"),
  old2 = load(release, "repeat");
assert.deepEqual(old.player, old2.player);
const names =
  "guided repeat late slow straight right center edge rider adjust grip fire pending step break retry touchdown step-touchdown release visible".split(
    " ",
  );
const entries = Object.fromEntries(names.map((n) => [n, load(candidate, n)]));
const {
  guided: g,
  repeat,
  late,
  slow,
  straight,
  right,
  center,
  edge,
  rider,
  adjust,
  grip,
  fire,
  pending,
  step,
  release: releaseKey,
} = entries;
const tape = (r) => r.extra.tape[1];
const saw = (r, regex) =>
  r.player.goals.filter(([, text]) => regex.test(text)).map((a) => a[0]);
assert.deepEqual(g.player, repeat.player);
assert.equal(g.player.hash, old.player.hash);
assert.deepEqual(g.player.launches[0], old.player.launches[0]);
assert.deepEqual(
  tape(g).frames.filter((a) => a[0] < 1758),
  tape(old).frames.filter((a) => a[0] < 1758),
);
assert(!saw(old, /steer right/).length);
assert.equal(old.player.finish[1], null);
assert.deepEqual(g.player.used, ["boat", "skis", "ball"]);
assert.equal(g.player.contact[0], 1788);
assert.deepEqual(g.player.finish, [null, 3660, null, null, null, null]);
assert.equal(saw(g, /then right to chalk/)[0], 1720);
assert.equal(saw(g, /steer right/)[0], 1741);
assert.equal(saw(g, /release sides/)[0], 1759);
for (const [issue, key, schedule] of [
  [1728, 4, 1738],
  [1747, 2, 1757],
  [1765, 0, 1775],
]) {
  assert(g.player.physical.some(([t, k]) => t === issue && k === key));
  assert(
    tape(g).queue.some(([, , k, , , , at]) => k === key && at === schedule),
  );
  assert(tape(g).frames.some(([t, k]) => t === schedule + 1 && k === key));
}
assert.equal(late.player.finish[1], 3660);
assert.equal(slow.player.finish[1], 3687);
assert.equal(releaseKey.player.finish[1], 3720);
assert(saw(releaseKey, /Release ↓/).length);
assert.equal(center.player.hash.replace("3080", "3116"), straight.player.hash);
assert.equal(right.player.hash, straight.player.hash);
assert.equal(center.player.hash, edge.player.hash);
for (const r of [center, edge, straight, right])
  assert.deepEqual(r.player.launches[0], g.player.launches[0]);
assert(center.player.finish.every(Boolean));
assert.equal(straight.player.finish[1], null);
assert.equal(edge.player.finish[1], null);
assert.equal(right.player.totals[1], 5);
assert.equal(center.player.totals[1], 5);
assert.equal(rider.player.hash, adjust.player.hash);
for (const r of [rider, adjust]) {
  assert.equal(r.player.launches[0][5], 3);
  assert(saw(r, /↑ Shared rope · no steering/)[0] < 2094);
  assert(!saw(r, /steer (left|right)/).length);
}
assert(!rider.player.contact);
assert.equal(adjust.player.contact[0], 2198);
assert.equal(adjust.player.finish[1], 3969);
assert.equal(pending.player.launches[0][5], 2);
assert.equal(tape(pending).frames.find((a) => a[10] === 2)[0], 2252);
assert(saw(fire, /Fire line · no steering/).length);
assert(saw(grip, /Stay on pier/).length);
const land = (r) =>
  tape(r).frames.find(
    (a) => a[0] > tape(r).l && a[4] < 0 && a[11] > 0 && a[12],
  );
assert.equal(land(entries.touchdown)[0], 1873);
assert.equal(land(entries["step-touchdown"])[0], 1870);
assert(saw(step, /Steps · keep straight/).length);
for (const r of [step, entries.break])
  assert.equal(saw(r, /steer (left|right)/).length, 0);
const delta = (r) =>
  Math.max(
    ...tape(r)
      .frames.filter((a) => a[8] != null)
      .map((a) => Math.abs(a[2] - a[8])),
  );
assert(delta(step) < 1);
assert(delta(entries.break) > 24);
assert(tape(entries.break).l < tape(step).l);
const touch = readJSON("touch.json");
assert.equal(touch.source, candidate);
assert.deepEqual(
  touch.rows.slice(0, 3).map((a) => a.field),
  ["b", "ba", ""],
);
assert(touch.rows[3].cam.x > touch.rows[2].cam.x);
assert.equal(touch.rows[3].mask, 0);
assert.equal(touch.host.contact[0], 2280);
assert(touch.other.pointers.length && touch.other.pointers.every((a) => a[3]));
const lower = readJSON("lower-left/touch.json");
assert.equal(lower.source, candidate);
assert.deepEqual(lower.host, touch.host);
assert.deepEqual(lower.other.queue, touch.other.queue);
const sticks = [touch, lower].map(({ rows, other }) => {
  assert.match(rows[1].info, /Choose a match/);
  assert(rows.slice(2).every((r) => !r.info.includes("Choose a match")));
  const motion = other.pointers.filter(([, , el]) => el.includes("touch-move"));
  assert(motion.every((e) => e[3]));
  assert.deepEqual(
    motion.map((e) => e[1]),
    ["pointerdown", "pointermove", "pointerup"],
  );
  return motion[0].slice(4);
});
assert.deepEqual(sticks[1], [72, 460]);
const makers = {};
for (const type of ["wide", "portrait"]) {
  const m = readJSON("maker/" + type + ".json");
  assert.equal(m.source, candidate);
  const label = (s) => m.rows.find((a) => a.stem === type + "-" + s).locator;
  for (const [side, n] of [
    ["left", 12],
    ["right", 18],
  ]) {
    assert.equal(label("drag-" + side), "Chalk " + side + " · start matters");
    assert.equal(label("drag-" + side), label("reopen-" + n));
  }
  assert.match(label("blocked"), /Check approach/);
  assert.match(label("obstruct"), /Check approach/);
  assert.match(label("denied-release"), /Cannot place/);
  assert.match(label("restored"), /above launch/);
  makers[type] = m.rows.length;
}
if (previous) {
  // Earlier recordings have a shorter post-rise tail. Compare every sample
  // retained on both sides as well as the complete action and score records.
  for (const name of names) {
    const before = JSON.parse(
      gunzipSync(read(file(previous, name + ".json.gz"))),
    );
    const now = entries[name];
    assert.equal(before.source, previous);
    for (const field of ["host", "player"])
      assert.deepEqual(now[field], before[field], name + " " + field);
    assert.deepEqual(now.extra.all, before.extra.all);
    before.extra.tape.forEach(({ frames, ...rest }, i) => {
      const { frames: next, ...current } = now.extra.tape[i];
      assert.deepEqual(current, rest);
      assert.deepEqual(next.slice(0, frames.length), frames);
    });
  }
  const before = JSON.parse(read(file(previous, "touch.json")));
  assert.deepEqual(touch.host, before.host);
  assert.deepEqual(touch.other.queue, before.other.queue);
  for (const view of ["wide", "portrait"]) {
    const name = "maker/" + view + ".json";
    const refs = ({ rows }) =>
      rows.map(({ stem, hash, locator }) => [stem, hash, locator]);
    assert.deepEqual(
      refs(readJSON(name)),
      refs(JSON.parse(read(file(previous, name)))),
    );
  }
  console.log("Matching player records and maker links against", previous);
}
const evidence = {
  release,
  candidate,
  makers,
  links: [g, center, adjust].map((r) => r.player.hash),
  races,
  stepOffsets: [delta(step), delta(entries.break)],
  touch: { contact: touch.host.contact[0], inputs: touch.other.queue, sticks },
};
writeFileSync(
  "docs/level-design/loop-03/qa/player-results.json",
  JSON.stringify(evidence, null, 2).replace(/\[[^\[\]]*\]/g, (s) =>
    JSON.stringify(JSON.parse(s)),
  ) + "\n",
);
console.log(Object.keys(races).length, makers, evidence.stepOffsets);
