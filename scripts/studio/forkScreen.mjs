import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chairs } from "../../src/games/edition/atlas/estuary.ts";
import { forkChannel, forkPlan, punt } from "../../src/games/edition/atlas/fork.ts";
import { forkOpening, forkPack } from "../../src/games/edition/atlas/forkPack.ts";
import { forkRun, raft } from "../../src/games/edition/atlas/forkRun.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";
import { ferryRoute } from "../../src/games/edition/maker/opening.ts";

const kit = process.env.FORK_SUPPLY ?? "G";
assert(["G", "L", "S"].includes(kit), "FORK_SUPPLY must be G, L or S");
const root = resolve(
  process.env.EVIDENCE || (kit === "G" ? "test-results/fork" : "test-results/fork-" + kit),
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
  const scenes = await Promise.all(sites.map((site) => forkOpening(site, pair, seed, kit)));
  assert.notEqual(scenes[0].site, scenes[1].site);
  assert.equal(scenes[0].content, scenes[1].content);
  const channel = forkChannel(plan);
  const initial = channel.read();
  const states = Array.from({ length: 3600 }, () => channel.step());
  const first = (condition) => states.findIndex(condition) + 1;
  const events = {
    motion: first((s) => s.logX !== initial.logX),
    hit: first((s) => s.impact),
    clear: first((s) => s.beaver === 1),
    far: first((s) => s.degrees >= 60),
    accessible: first((s) => s.raftX < 57),
  };
  const { motion, hit, clear, far, accessible } = events;
  assert(
    motion > 0 &&
      motion <= 60 &&
      hit > motion &&
      far > hit &&
      far > clear &&
      clear > 0 &&
      far <= 240,
  );
  assert(accessible > far && accessible <= 600);
  assert(
    states.slice(-60).some((s) => s.logX !== states.at(-1).logX || s.logY !== states.at(-1).logY),
  );
  assert(states.slice(-720).some((s) => s.impact));
  assert(
    states.every(
      (s, i) => Math.abs(s.raftX - (i ? states[i - 1] : initial).raftX) <= plan.speed / 60 + 1e-9,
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
    const pack = forkPack(site, kit);
    assert.deepEqual(pack.catalogue[pair - 1], { seed, digest: starts.at(-1).digests[index] });
    assert.deepEqual(await pack.build(pair), scenes[index]);
  }
  save(`state-${pair}`, { version, scenes, initial, states });
}
assert.equal(phase.size, 2);
assert.equal(new Set(starts.map((s) => s.digests[0])).size, starts.length);
save("candidates", { version, starts });

function control(plan, s, r, kind) {
  const jumping = kind !== "road";
  const wait = kind === "late" || kind === "held" || kind === "pry";
  const aiming = kind === "held" || kind === "pry";
  return {
    axis: wait && r.x >= 46 && s.tick < 800 ? 0 : ferryRoute(r, false).axis,
    jump: jumping && r.x >= 49.45 && r.y >= 24 && r.x < 54,
    pull: aiming && (kind === "held" || Math.abs(r.x - plan.socketX) < 0.45),
  };
}
async function cross(plan, name, kinds, remove = {}, tape) {
  const run = await forkRun(plan, 4, null, remove);
  const frames = [],
    inputs = [],
    punts = chairs.map(() => null),
    landings = chairs.map(() => null);
  try {
    let s = run.read();
    if (name === "road")
      frames.push(s.riders.map((r) => [Math.round(r.x * 1000), Math.round(r.y * 1000)]));
    while (!s.closed) {
      const commands = tape ? tape[s.tick] : s.riders.map((r, i) => control(plan, s, r, kinds[i]));
      inputs.push(commands);
      s = run.step(commands);

      const row = s.riders.map((r, i) => {
        if (r.support?.id === raft.id) landings[i] ??= s.tick;
        if (r.support?.id === punt.id) punts[i] ??= s.tick;
        if (r.jumped) assert(r.vy <= 9.000001);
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
      finalDegrees: s.water.degrees,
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

const both = chairs.map((i) => (i % 2 ? "late" : "early"));
const summary = [];
for (const [pair, plan] of phase) {
  const road = await cross(
    plan,
    "road",
    chairs.map(() => "road"),
  );
  assert(road.result.ticks.every((t) => t === 1685));
  const scene = await forkPack("EMl", kit).build(pair);
  assert.equal(await fingerprint(road.frames.map((row) => row[0])), scene.road.trace);
  const original = await cross(plan, "windows", both);
  assert.deepEqual(
    original.result.landings.map(Boolean),
    both.map((c) => c === (pair === 1 ? "early" : "late")),
  );
  const replay = await cross(plan, "replay", both, {}, original.inputs);
  assert.deepEqual(replay.frames, original.frames);
  const removed = await cross(plan, "dry", both, { flow: false });
  const blocked = await cross(
    plan,
    "jam",
    chairs.map(() => "held"),
    { twig: false },
  );
  for (const negative of [removed, blocked]) {
    assert(negative.result.landings.every((t) => t === null));
    assert.equal(negative.result.owner, null);
  }
  const rescue = await cross(
    plan,
    kit === "G" ? "pry" : kit === "L" ? "wedge" : "cast",
    chairs.map(() => "pry"),
    { twig: false },
  );
  assert.equal(rescue.result.owner, 4);
  assert(rescue.result.landings.every((t) => t !== null));
  const substitute = await cross(
    plan,
    "empty",
    chairs.map(() => "pry"),
    { load: false },
  );
  assert.equal(substitute.result.owner, 4);
  if (kit === "S") {
    // Unlike the latch, a drifting punt can physically move a raft
    // with no log. The sorting gauge must still read zero.
    assert(substitute.result.landings.every((t) => t !== null));
    assert(substitute.result.punts.every((t) => t !== null));
    assert.equal(substitute.result.finalDegrees, 0);
  } else {
    assert(substitute.result.landings.every((t) => t === null));
  }
  assert.equal(rescue.result.launched, true);
  assert.equal(rescue.result.willow, kit === "L" ? 1 : 0);
  if (kit === "S") assert(rescue.result.punts.every((t) => t !== null));
  const exact = await cross(plan, "intervention-replay", both, { twig: false }, rescue.inputs);
  assert.deepEqual(exact.frames, rescue.frames);
  assert.deepEqual(exact.result, { ...rescue.result, name: "intervention-replay" });
  const dry = await cross(
    plan,
    "still",
    chairs.map(() => "pry"),
    { flow: false },
  );
  assert.equal(dry.result.owner, 4);
  assert(dry.result.landings.every((t) => t === null));
  summary.push(
    [road, original, replay, removed, blocked, rescue, substitute, exact, dry].map((s) => s.result),
  );
}
save("runs", { version, summary });
console.log("M1B" + kit, version, starts.length, "candidates, 2 retained, 2 site bindings each");
