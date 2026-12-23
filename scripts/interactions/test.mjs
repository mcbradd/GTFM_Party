import assert from "node:assert/strict";
import { after, test } from "node:test";
import { runtime } from "../item-qa/catalog.mjs";
import { coverage, judge, queries } from "./evidence.mjs";
import { physicalKey, release } from "./physics.mjs";
import { toolTrial } from "./tools.mjs";

const g = await runtime();
after(() => g.server.close());
const load = (name) => g.server.ssrLoadModule("/src/games/edition/" + name + ".ts");
Object.assign(g, await load("actions"), await load("placement"));
const { hasGrip } = await load("airspace");
const { randomRoll } = await load("raceChoices");

test("an omitted, duplicated or unexpected case cannot pass", () => {
  assert.throws(() => coverage([]));
  assert.throws(() => coverage(["a", "a"]));
  const plan = coverage(["a", "b"]);
  plan.accept("a");
  assert.throws(() => plan.accept("a"));
  assert.throws(() => plan.accept("c"));
  assert.throws(() => plan.finish());
  plan.accept("b");
  plan.finish();
});

test("both independent observations and the corresponding physical trace must survive", () => {
  const good = {
    rule: "placement",
    trace: 0,
    mode: "maker",
    role: "anchor",
    contract: [{ name: "role", expected: "anchor", actual: "anchor" }],
    behavior: [{ name: "cut", expected: false, actual: false }],
  };
  const trace = {
    mode: "maker",
    role: "anchor",
    end: [1, 2, 0, 0],
    checks: [{ name: "fixed", expected: 1, actual: 1 }],
  };
  assert.deepEqual(judge(good, [trace]), []);
  for (const edit of [
    { trace: undefined },
    { trace: 1 },
    { mode: "private" },
    { behavior: good.contract },
    { contract: [] },
    { behavior: [] },
  ]) {
    assert(judge({ ...good, ...edit }, [trace]).length);
  }
  for (const vector of ["contract", "behavior"]) {
    const row = structuredClone(good);
    row[vector][0].actual = "corrupted";
    assert(judge(row, [trace]).length);
  }
  trace.checks[0].actual = 2;
  assert.deepEqual(judge(good, [trace]), ["fixed"]);
});

test("arch piers grip but an opening or a suspended bearing cannot", () => {
  const hook = { x: 0, y: -24 };
  for (const [kind, width, pier] of [
    ["arch", 260, 93],
    ["mill", 350, 132],
    ["viaduct", 160, 42],
    ["pine", 210, 42],
    ["left", 340, 42],
  ]) {
    const terrain = {
      shelves: [{ kind, width, x: -width / 2, y: 0, bearings: [{ x: 0, floor: 320 }] }],
    };
    for (const x of [-pier, pier]) {
      assert(hasGrip(terrain, { x, y: 296 }, hook));
      assert(!hasGrip(terrain, { x, y: 302 }, hook));
    }
    assert(!hasGrip(terrain, { x: 0, y: 296 }, hook));
  }
});

test("gloves never alter a single jump, even at a cliff, on any seat", () => {
  for (let i = 0; i < 6; i++) {
    for (const scenario of ["normal", "gap", "grace", "drop", "drift"]) {
      const trial = toolTrial(g, "equip gloves", "climb", i, !!(i % 2), scenario);
      assert.equal(trial.observations.jumpFrames, 160);
      assert.deepEqual(
        trial.checks.filter((c) => !c.ok),
        [],
        scenario,
      );
    }
  }
});

test("only explicit transport can lift the owner, with no credit for wall gear", () => {
  for (const seat of [0, 5]) {
    for (const [word, role, scenario] of [
      ["rope gun", "line", "normal"],
      ["equip fan", "fan", "normal"],
      ["equip steps", "step", "normal"],
      ["equip drone", "drone", "normal"],
      ["equip helicopter", "rotor", "normal"],
      ["ice axe", "climb", "drop"],
      ["pitons", "climb", "drop"],
    ]) {
      const trial = toolTrial(g, word, role, seat, true, scenario);
      assert.equal(trial.observations.jumpFrames, 160, word);
      assert.deepEqual(
        trial.checks.filter((c) => !c.ok),
        [],
        word,
      );
    }
  }
});

test("catch the original exploit even if ownership and placement are valid", () => {
  const mutant = {
    ...g,
    river(...args) {
      const s = g.river(...args);
      const race = s.race;
      s.race = (inputs) => {
        const result = race(inputs);
        if (inputs[0].jump)
          s.racers[0].rising = {
            tool: "climb",
            tick: 1,
            start: 296,
            rise: 337,
            x: 70,
            hook: { x: 70, y: -41 },
          };
        return result;
      };
      return s;
    },
  };
  const trial = toolTrial(mutant, "equip gloves", "climb", 0, false, "gap");
  assert(trial.checks.some((c) => c.name === "no air climb" && !c.ok));
});

test("even a one-tick midair boost hidden by a normal landing is detected", () => {
  const mutant = {
    ...g,
    river(...args) {
      const s = g.river(...args);
      const race = s.race;
      let frame = 0;
      s.race = (inputs) => {
        const result = race(inputs);
        if ((inputs[4].jump || frame) && ++frame === 19)
          s.racers[4].body.setLinvel({ x: 0, y: -g.jumpSpeed }, true);
        return result;
      };
      return s;
    },
  };
  const trial = toolTrial(mutant, "equip gloves", "climb", 4, true, "normal");
  assert(trial.checks.some((c) => c.name === "ordinary jump" && c.actual === 19 && !c.ok));
});

test("the rule probes reject invented cutting, heat and missing reactions", () => {
  const scene = g.river();
  try {
    scene.lineUp();
    const query = queries(
      { ...g, canCut: () => true, thermalStep: () => {}, react: () => new Map() },
      scene,
    );
    const failed = query(g.coursePiece("shirt"), 112).filter(
      (c) => JSON.stringify(c.expected) !== JSON.stringify(c.actual),
    );
    for (const name of ["cut with", "signal and velocity"])
      assert(failed.some((c) => c.name.startsWith(name)));
    assert(
      query(g.coursePiece("ice"), 112).some(
        (c) => c.name === "hearth contact" && c.actual !== c.expected,
      ),
    );
  } finally {
    scene.dispose();
  }
});

test("seeded physical replay is stable and sensitive to changed conditions", () => {
  const p = g.describe("water lily");
  const run = (seed) => {
    const random = randomRoll(seed);
    return release(
      g,
      "water lily",
      p,
      "library",
      "float",
      Math.floor(random() * 6),
      155 + Math.floor(random() * 18),
    );
  };
  const a = run(42);
  assert.deepEqual(a, run(42));
  assert.notDeepEqual(a.early, run(43).early);
  assert(a.end[1] + p.h / 2 < g.riverbed - 1);
  assert.notEqual(
    physicalKey(p, "library", "float"),
    physicalKey({ ...p, density: 2 }, "library", "float"),
  );
});
