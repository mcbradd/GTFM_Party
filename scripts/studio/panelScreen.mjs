import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chairs } from "../../src/games/edition/atlas/estuary.ts";
import {
  bark,
  hollowRoute,
  lampX,
  panelChannel,
  panelPlan,
  panelRun,
  reach,
  reed,
  rest,
  shadeX,
} from "../../src/games/edition/atlas/panel.ts";
import { panelOpening, panelPack } from "../../src/games/edition/atlas/panelPack.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";

const root = resolve(process.env.EVIDENCE || "test-results/panel");
const version = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
mkdirSync(root, { recursive: true });
function save(name, record) {
  writeFileSync(resolve(root, `${name}.json`), `${JSON.stringify({ version, ...record })}\n`);
}
const mm = (v) => Math.round(v * 1000);
const location = (r) => [mm(r.x), mm(r.y)];
async function drive(plan, name, remove = {}, tape) {
  const spent = name === "spent";
  const run = await panelRun(
    plan,
    4,
    spent ? 1 : null,
    spent ? { lampOwner: 3, shadeOwner: 2 } : undefined,
    remove,
  );
  const panels = chairs.map(() => null),
    rafts = chairs.map(() => null),
    jumps = chairs.map(() => []);
  const inputs = [],
    frames = [];
  try {
    let f = run.read();
    frames.push(f.riders.map(location));
    while (!f.closed) {
      const commands = tape
        ? tape[f.tick]
        : f.riders.map((r, seat) => {
            if (name === "windows" && seat % 2 && f.tick < plan.half)
              return { axis: 0, jump: false };
            const act =
              name === "supply" || spent
                ? [plan.socketX]
                : name === "lamp"
                  ? [lampX]
                  : name === "shade"
                    ? [lampX, shadeX]
                    : [];
            return {
              ...hollowRoute(r, name !== "road"),
              pull: name === "held" || act.some((x) => Math.abs(r.x - x) < 0.45),
            };
          });
      inputs.push(commands);
      const before = f;
      f = run.step(commands);
      frames.push(
        f.riders.map((r, i) => {
          const support = r.support?.id;
          if (support === bark.id) panels[i] ??= f.tick;
          if (support === reed.id) rafts[i] ??= f.tick;
          if (r.jumped) {
            const prior = before.riders[i].support;
            assert(prior && r.vy <= 9.000001);
            jumps[i].push([f.tick, prior.id]);
          }
          return location(r);
        }),
      );
    }
    assert(f.ticks.every((t) => t !== null));
    const result = { ticks: f.ticks, panels, rafts, jumps, owner: f.owner, state: f.state };
    if (!tape)
      save(
        [plan.kit, plan.seed, name, Object.keys(remove)[0]]
          .filter((v) => v !== undefined)
          .join("-"),
        { plan, name, remove, result, inputs, frames },
      );
    return { inputs, frames, result };
  } finally {
    run.dispose();
  }
}

for (const kit of process.env.PANEL_SUPPLY ? [process.env.PANEL_SUPPLY] : ["G", "L", "S"]) {
  const pack = panelPack("EFc", kit),
    starts = [],
    selected = new Map();
  for (let seed = 0; seed < 20; seed++) {
    const plan = await panelPlan(seed, kit);
    const pair = plan.bright ? 1 : 2;
    const channel = panelChannel(plan);
    const observations = [];
    let loaded = false,
      parked = false;
    for (let step = 1; step <= 3600; step++) {
      const prev = channel.read(),
        s = channel.step(null, null, false);
      if ([60, 240, 600, 3600].includes(step)) {
        assert.notEqual(s.edge, prev.edge);
        observations.push(s);
      }
      if (s.load === 1000 && s.panelX === reach) loaded = true;
      if (loaded && s.panelX === rest) parked = true;
    }
    assert(loaded && parked);
    const scene = await panelOpening("EFc", pair, seed, kit);
    const digest = await fingerprint(scene);
    starts.push({ plan, pair, digest, observations });
    if (!selected.has(pair)) {
      selected.set(pair, plan);
      assert.deepEqual(pack.catalogue[pair - 1], { seed, digest });
      assert.deepEqual(await pack.build(pair), scene);
    }
  }
  assert.equal(selected.size, 2);
  assert.equal(new Set(starts.map((s) => s.digest)).size, 20);
  save(`${kit}-starts`, { starts });
  const runs = [];
  for (const [pair, plan] of selected) {
    const check = async (name, remove = {}, replay = false) => {
      const live = await drive(plan, name, remove);
      if (replay) assert.deepEqual(await drive(plan, name, remove, live.inputs), live);
      runs.push({ pair, name, remove, replay, ...live.result });
      return live.result;
    };
    const road = await drive(plan, "road");
    const scene = await pack.build(pair);
    assert.equal(await fingerprint(road.frames.map((row) => row[0])), scene.road.trace);
    assert(road.result.ticks.every((t) => t + 1 === scene.road.ticks));
    const windows = await check("windows", {}, true);
    assert.deepEqual(
      windows.panels.map(Boolean),
      chairs.map((i) => i % 2 === pair - 1),
    );
    assert(windows.jumps.every((js) => js.length === 1));
    const low = await check("lamp");
    assert.equal(low.state.nearLoad, 1000);
    assert.equal(low.state.load, 0);
    assert.equal(low.state.lampOwner, 4);
    assert(low.panels.every(Boolean));
    const covered = await check("shade");
    assert.equal(covered.state.shadeOwner, 4);
    assert(covered.panels.every((t) => Boolean(t) === plan.bright));
    const opaque = await check("lamp", { pane: "opaque" });
    assert.deepEqual(opaque.panels, covered.panels);
    assert.equal(opaque.state.nearLoad, 0);
    const supply = await check("supply", {}, true);
    assert.equal(supply.owner, 4);
    assert(supply.ticks.every((t) => t < road.result.ticks[0]));
    const rafts = kit === "S" && !plan.bright;
    assert(supply.rafts.every((t) => Boolean(t) === rafts));
    assert(
      supply.jumps.every((js) => js.length === (rafts ? 2 : 1) && (!rafts || js[1][1] === reed.id)),
    );
    for (const name of ["spent", "held"]) {
      const result = await check(name);
      assert.equal(result.owner, name === "spent" ? 1 : null);
      assert(!result.state.launched && !result.state.lamp);
      assert.deepEqual(result.panels, covered.panels);
    }
    for (const remove of [{ swarm: false }, { cable: false }, { panel: false }]) {
      const missing = await check("lamp", remove);
      assert(!missing.panels.some(Boolean));
      assert(missing.ticks.every((t) => t > low.ticks[0]));
    }
  }
  save(`${kit}-runs`, { runs });
  console.log(
    kit,
    version,
    starts.length,
    "starts",
    runs.length,
    "trials",
    runs.filter((r) => r.replay).length,
    "exact replays",
  );
}
