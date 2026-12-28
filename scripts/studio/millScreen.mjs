import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chairs } from "../../src/games/edition/atlas/estuary.ts";
import { forkPlan, punt, raft } from "../../src/games/edition/atlas/fork.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";

export async function millScreen({
  id,
  kit,
  candidates,
  opening,
  installed,
  drive,
  control,
  gauge,
  checkWindows,
  checks,
}) {
  assert(["G", "L", "S"].includes(kit), "Select G, L or S");
  const root = resolve(
    process.env.EVIDENCE || (kit === "G" ? `test-results/${id}` : `test-results/${id}-${kit}`),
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
    const scenes = await Promise.all(sites.map((site) => opening(site, pair, seed, kit)));
    assert.notEqual(scenes[0].site, scenes[1].site);
    assert.equal(scenes[0].content, scenes[1].content);

    const { initial, states, events } = candidates(plan);
    assert.equal(states.length, 3600);
    starts.push({
      plan,
      pair,
      events,
      digests: await Promise.all(scenes.map((o) => fingerprint(o))),
    });
    if (phase.has(pair)) continue;
    phase.set(pair, plan);
    for (const [index, site] of sites.entries()) {
      const pack = installed(site, kit);
      assert.deepEqual(pack.catalogue[pair - 1], { seed, digest: starts.at(-1).digests[index] });
      assert.deepEqual(await pack.build(pair), scenes[index]);
    }
    save(`state-${pair}`, { version, scenes, initial, states });
  }
  assert.equal(phase.size, 2);
  assert.equal(new Set(starts.map((s) => s.digests[0])).size, starts.length);
  save("candidates", { version, starts });

  async function cross(plan, name, remove = {}, tape) {
    const run = await drive(plan, 4, name === "spent" ? 0 : null, remove);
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
        ...gauge(s.water),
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
    const scene = await installed("EMl", kit).build(pair);
    assert.equal(await fingerprint(road.frames.map((row) => row[0])), scene.road.trace);
    const windows = await check("windows");
    checkWindows(windows.result);
    assert.deepEqual(
      windows.result.landings.map(Boolean),
      chairs.map((i) => i % 2 === pair - 1),
    );
    assert.deepEqual(
      windows.result.ticks.map((t) => t < 1685),
      windows.result.landings.map(Boolean),
    );

    const rescue = await checks(check, plan);
    for (const live of [windows, rescue]) {
      const name = `${live.result.name}-replay`;
      const replay = await check(name, {}, live.inputs);
      assert.deepEqual(replay.frames, live.frames);
      assert.deepEqual(replay.result, { ...live.result, name });
    }
    summary.push(runs);
  }
  save("runs", { version, summary });
  console.log(id, kit, version, starts.length, "candidates, 2 retained, 2 site bindings each");
}
