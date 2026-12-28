import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chairs } from "../../src/games/edition/atlas/estuary.ts";
import {
  bloomChannel,
  bloomRun,
  pad,
  padChannel,
  padRun,
  petal,
  rinseX,
  shutterX,
} from "../../src/games/edition/atlas/fen.ts";
import { bloomPack, fenOpening, padPack } from "../../src/games/edition/atlas/fenPack.ts";
import { hollowRoute, panelPlan, reed } from "../../src/games/edition/atlas/panel.ts";
import { fingerprint } from "../../src/games/edition/contracts/bytes.ts";

const version = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const root = resolve(process.env.EVIDENCE || "test-results/fen");
mkdirSync(root, { recursive: true });
function save(name, record) {
  writeFileSync(resolve(root, `${name}.json`), `${JSON.stringify({ version, ...record })}\n`);
}
const xy = (r) => [Math.round(r.x * 1000), Math.round(r.y * 1000)];

function observe(plan, family) {
  const frog = family === "B";
  const machine = (frog ? padChannel : bloomChannel)(plan);
  const samples = [];
  let high = false,
    low = false;
  for (let i = 1; i <= 3600; i++) {
    const before = machine.read();
    const s = machine.step(null, false);
    if ([60, 240, 600, 3600].includes(i)) {
      assert.notEqual(s.edge, before.edge);
      samples.push(s);
    }
    if (frog) {
      if (s.depth > 100) low = true;
      if (s.depth < -100) high = true;
      if (s.ballast === 0) assert.equal(s.sap, 0);
    } else {
      if (s.opening === 0) low = true;
      if (s.opening === 1000) high = true;
    }
  }
  assert(low && high);
  return samples;
}
async function cross(family, plan, kind, remove, tape) {
  const frog = family === "B";
  const spent = kind === "spent";
  const run = await (frog ? padRun : bloomRun)(plan, 4, spent ? 2 : null, spent ? 3 : null, remove);
  const lever = frog ? rinseX : shutterX;
  const frames = [],
    inputs = [],
    events = chairs.map(() => []),
    jumps = chairs.map(() => []);
  try {
    let f = run.read();
    frames.push(f.riders.map(xy));
    while (!f.closed) {
      const cmds = tape
        ? tape[f.tick]
        : f.riders.map((r, i) => {
            if (kind === "windows" && i % 2 === 1 && f.tick < plan.half)
              return { axis: 0, jump: false };
            const c = hollowRoute(r, kind !== "road");
            if (r.support?.id === pad.id) c.jump = r.x <= 48.6;
            return {
              ...c,
              pull:
                kind === "held" ||
                ((spent || kind === "lever") && Math.abs(r.x - lever) < 0.45) ||
                ((spent || kind === "supply") && Math.abs(r.x - plan.socketX) < 0.45),
            };
          });
      inputs.push(cmds);
      const prior = f;
      f = run.step(cmds);
      frames.push(
        f.riders.map((r, i) => {
          const id = r.support?.id;
          if (id && id !== prior.riders[i].support?.id) events[i].push([f.tick, id, ...xy(r)]);
          if (r.jumped) {
            const base = prior.riders[i].support?.id;
            assert(base && r.vy - r.carrierY <= 9.000001);
            jumps[i].push([f.tick, base]);
          }
          return xy(r);
        }),
      );
    }
    assert(f.ticks.every((t) => t !== null));
    const result = {
      kind,
      remove,
      seed: plan.seed,
      owner: f.owner,
      ticks: f.ticks,
      events,
      jumps,
      state: f.state,
    };
    if (!tape)
      save([family, plan.kit, plan.seed, kind, ...Object.keys(remove)].join("-"), {
        plan,
        inputs,
        frames,
        result,
      });
    return { inputs, frames, result };
  } finally {
    run.dispose();
  }
}

for (const kit of process.env.FEN_SUPPLY ? [process.env.FEN_SUPPLY] : ["G", "L", "S"]) {
  for (const family of ["B", "C"]) {
    const frog = family === "B";
    const pack = (frog ? padPack : bloomPack)("EFc", kit);
    const selected = new Map(),
      starts = [],
      trials = [];
    for (let seed = 0; seed < 20; seed++) {
      const plan = await panelPlan(seed, kit);
      const pair = plan.bright ? 1 : 2;
      const scene = await fenOpening(family, "EFc", pair, seed, kit);
      const digest = await fingerprint(scene);
      starts.push({ plan, pair, digest, observations: observe(plan, family) });
      if (!selected.has(pair)) {
        selected.set(pair, plan);
        assert.deepEqual(pack.catalogue[pair - 1], { seed, digest });
        assert.deepEqual(await pack.build(pair), scene);
      }
    }
    assert.equal(selected.size, 2);
    assert.equal(new Set(starts.map((s) => s.digest)).size, 20);
    save(`${family}-${kit}-starts`, { starts });
    for (const [pair, plan] of selected) {
      async function check(kind, remove = {}, replay = false) {
        const live = await cross(family, plan, kind, remove);
        if (replay) assert.deepEqual(await cross(family, plan, kind, remove, live.inputs), live);
        trials.push({ ...live.result, replay });
        return live;
      }
      const road = await check("road");
      const scene = await pack.build(pair);
      for (const i of chairs) {
        assert.equal(road.result.ticks[i] + 1, scene.road.ticks);
        assert.equal(await fingerprint(road.frames.map((frame) => frame[i])), scene.road.trace);
      }
      const w = (await check("windows", {}, true)).result;
      for (const i of chairs) {
        const early = i % 2 === 0;
        const short = early !== plan.bright;
        assert.equal(w.ticks[i] - (early ? 0 : plan.half) < road.result.ticks[i], short);
        assert.equal(
          w.events[i].some(([, id]) => id === (frog ? pad.id : petal.id)),
          frog || short,
        );
        assert.equal(w.jumps[i].length, frog ? 2 : 1);
        if (frog) assert.equal(w.jumps[i][1][1], pad.id);
      }
      const altered = (await check("lever")).result;
      assert.equal(frog ? altered.state.rinseOwner : altered.state.shutterOwner, 4);
      assert(altered.ticks.every((t) => t < 1200));
      const stock = (await check("supply", {}, true)).result;
      assert.equal(stock.owner, 4);
      assert(stock.ticks.every((t) => t < 1200));
      if (frog) {
        assert(stock.jumps.every((js) => js.length === 2 && js[1][1] === pad.id));
        if (kit === "S") assert.equal(stock.state.float, 1);
      } else {
        const sail = plan.bright && kit === "S";
        assert(
          stock.events.every((row) => row.some(([, id]) => id === (sail ? reed.id : petal.id))),
        );
        assert(
          stock.jumps.every((row) =>
            sail ? row.length === 2 && row[1][1] === reed.id : row.length === 1,
          ),
        );
      }
      for (const kind of ["held", "spent"]) {
        const r = (await check(kind)).result;
        assert.equal(r.owner, kind === "spent" ? 2 : null);
        assert.equal(frog ? r.state.rinseOwner : r.state.shutterOwner, kind === "spent" ? 3 : null);
        assert(!r.state.launched);
        assert.equal(r.ticks[0], w.ticks[0]);
      }
      const losses = frog
        ? [{ escape: false }, { pad: false }, plan.bright ? { rinse: false } : { rain: false }]
        : [
            { growth: false },
            { petal: false },
            plan.bright ? { shutter: false } : { shadow: false },
          ];
      for (const loss of losses) {
        const missing = (await check(plan.bright ? "lever" : "natural", loss)).result;
        assert(missing.ticks.every((t) => t > road.result.ticks[0]));
      }
    }
    save(`${family}-${kit}-trials`, { trials });
    console.log(
      version,
      family,
      kit,
      starts.length,
      "seeds",
      trials.length,
      "crossings",
      trials.filter((r) => r.replay).length,
      "replays",
    );
  }
}
