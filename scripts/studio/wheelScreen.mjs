import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chairs } from "../../src/games/edition/atlas/estuary.ts";
import { forkPlan, punt, raft } from "../../src/games/edition/atlas/fork.ts";
import { pegX, pinX, wheelChannel, wheelRun } from "../../src/games/edition/atlas/wheel.ts";
import { wheelOpening, wheelPack } from "../../src/games/edition/atlas/wheelPack.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../src/games/edition/maker/opening.ts";

const kit = process.env.WHEEL_SUPPLY ?? "G";
assert(["G", "L", "S"].includes(kit), "WHEEL_SUPPLY must be G, L or S");
const root = resolve(
  process.env.EVIDENCE || (kit === "G" ? "test-results/wheel" : `test-results/wheel-${kit}`),
);
mkdirSync(root, { recursive: true });
function save(name, value) {
  writeFileSync(resolve(root, `${name}.json`), `${JSON.stringify(value)}\n`);
}
const starts = [];
const phase = new Map();
const sites = ["EMl", "EMw"];
const version = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

// Consecutive public seeds, first admissible start per feeder. No
// run-time retries. The road certificate checks the whole raft stroke.
for (let seed = 0; seed < 20; seed++) {
  const plan = await forkPlan(seed, kit);
  const pair = plan.wheelFirst ? 1 : 2;
  const scenes = await Promise.all(sites.map((site) => wheelOpening(site, pair, seed, kit)));
  assert.notEqual(scenes[0].site, scenes[1].site);
  assert.equal(scenes[0].content, scenes[1].content);
  const channel = wheelChannel(plan);
  const initial = channel.read();
  const states = Array.from({ length: 3600 }, (_, i) => channel.step(i === 239 ? { pin: 3 } : {}));
  const first = (fn) => states.findIndex(fn) + 1;
  const events = {
    clear: first((w) => w.clear),
    release: first((w) => w.pinSeat === 3),
    wind: first((w) => w.taut),
    dock: first((w) => w.raftX === plan.mooring),
  };
  assert(events.clear > 0 && events.clear < events.release && events.release === 240);
  assert(events.wind > events.release && events.dock > events.wind && events.dock <= 600);
  for (const tick of [60, 240, 600, 3600]) {
    const w = states[tick - 1],
      prev = states[tick - 2];
    assert(w.spin > 0 && w.wheel !== prev.wheel && w.fishX !== prev.fishX);
    if (tick <= 240) assert.equal(w.raftX === initial.raftX, tick < 240);
    else assert.notEqual(w.raftX, prev.raftX);
  }
  assert(states.slice(-600).some((w) => w.taut));
  assert(states.slice(-600).some((w) => !w.taut));
  assert(
    states.every(
      (w, i) => Math.abs(w.raftX - (i ? states[i - 1] : initial).raftX) <= plan.speed / 60 + 1e-9,
    ),
  );
  starts.push({
    plan,
    pair,
    events,
    digests: await Promise.all(scenes.map((o) => fingerprint(o))),
  });
  if (phase.has(pair)) continue;
  phase.set(pair, plan);
  for (const [index, site] of sites.entries()) {
    const pack = wheelPack(site, kit);
    assert.deepEqual(pack.catalogue[pair - 1], { seed, digest: starts.at(-1).digests[index] });
    assert.deepEqual(await pack.build(pair), scenes[index]);
  }
  save(`state-${pair}`, { version, scenes, initial, states });
}
assert.equal(phase.size, 2);
assert.equal(new Set(starts.map((s) => s.digests[0])).size, starts.length);
save("candidates", { version, starts });

function control(s, plan, name, r, i) {
  const road = ferryRoute(r, false);
  if (name === "road") return road;
  const rescue = ["rescue", "spent", "pinned", "no-current"].includes(name);
  const delay = (rescue ? plan.wheelFirst : i % 2 === 0) ? 620 : 710;
  const near = (x) => Math.abs(x - r.x) < 0.4;
  return {
    axis: s.tick < delay && r.x > 47.88 ? 0 : road.axis,
    jump: r.x >= 49.45 && r.x < 54 && r.y >= 24,
    pull:
      (name !== "pinned" && near(pinX)) ||
      ((name === "jam" || rescue) && near(pegX)) ||
      (rescue && near(plan.socketX)),
  };
}
async function cross(plan, name, remove = {}, tape) {
  const run = await wheelRun(plan, 4, name === "spent" ? 0 : null, remove);
  const frames = [],
    inputs = [],
    punts = chairs.map(() => null),
    landings = chairs.map(() => null);
  try {
    let s = run.read();
    if (name === "road")
      frames.push(s.riders.map((r) => [Math.round(r.x * 1000), Math.round(r.y * 1000)]));
    while (!s.closed) {
      const commands = tape ? tape[s.tick] : s.riders.map((r, i) => control(s, plan, name, r, i));
      inputs.push(commands);
      const before = s;
      s = run.step(commands);

      const row = s.riders.map((r, i) => {
        if (r.support?.id === raft.id) landings[i] ??= s.tick;
        if (r.support?.id === punt.id) punts[i] ??= s.tick;
        if (r.jumped) assert(before.riders[i].support && r.vy <= 9.000001);
        return [Math.round(r.x * 1000), Math.round(r.y * 1000)];
      });
      frames.push(row);
    }
    if (tape) assert.equal(tape.length, inputs.length);
    assert(s.ticks.every((t) => t !== null));
    const result = {
      seed: plan.seed,
      name,
      ticks: s.ticks,
      owner: s.owner,
      landings,
      punts,
      kit,
      willow: s.water.willow,
      launched: s.water.launched,
      peg: s.water.pegSeat,
      pin: s.water.pinSeat,
      spin: s.water.milliRadiansPerSecond,
    };
    save(`${plan.seed}-${name}`, { version, result, inputs, frames });
    console.log(
      plan.seed,
      name,
      s.ticks.join(","),
      "landed",
      landings.filter(Boolean).length,
      "owner",
      s.owner,
    );
    return { result, inputs, frames };
  } finally {
    run.dispose();
  }
}

const summary = [];
for (const [pair, plan] of phase) {
  const runs = [];
  const check = async (...args) => {
    const r = await cross(plan, ...args);
    runs.push(r.result);
    return r;
  };
  const road = await check("road");
  assert(road.result.ticks.every((t) => t === 1685));
  const scene = await wheelPack("EMl", kit).build(pair);
  assert.equal(await fingerprint(road.frames.map((row) => row[0])), scene.road.trace);
  const windows = await check("windows");
  assert.equal(windows.result.pin, 4);
  assert.deepEqual(
    windows.result.landings.map(Boolean),
    chairs.map((i) => i % 2 === pair - 1),
  );
  assert.deepEqual(
    windows.result.ticks.map((t) => t < 1685),
    windows.result.landings.map(Boolean),
  );
  for (const [name, remove] of [
    ["dry", { flow: false }],
    ["guarded", { fish: false }],
    ["line", { line: false }],
    ["jam", {}],
    ["spent", {}],
    ["pinned", {}],
    ["no-current", { flow: false }],
  ]) {
    const { result: r } = await check(name, remove);
    assert(r.landings.every((t) => t === null) && r.punts.every((t) => t === null));
    assert.equal(
      r.owner,
      name === "spent" ? 0 : name === "pinned" || name === "no-current" ? 4 : null,
    );
    assert.equal(r.pin, ["line", "jam", "spent"].includes(name) ? 4 : null);
    if (["jam", "spent", "dry", "no-current"].includes(name)) assert.equal(r.spin, 0);
  }
  const rescue = await check("rescue");
  const r = rescue.result;
  assert.equal(r.owner, 4);
  assert.equal(r.peg, 4);
  assert.equal(r.pin, 4);
  assert(r.landings.every(Boolean));
  assert(r.ticks.every((t) => t < 1685));
  assert.equal(r.willow, kit === "L" ? 1 : 0);
  assert.equal(r.spin > 0, kit !== "S");
  assert.equal(r.punts.every(Boolean), kit === "S");
  for (const live of [windows, rescue]) {
    const name = `${live.result.name}-replay`;
    const replay = await check(name, {}, live.inputs);
    assert.deepEqual(replay.frames, live.frames);
    assert.deepEqual(replay.result, { ...live.result, name });
  }
  summary.push(runs);
}
save("runs", { version, summary });
console.log(`M1A${kit}`, version, starts.length, "candidates, 2 retained, 2 site bindings each");
