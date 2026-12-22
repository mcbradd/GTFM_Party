import assert from "node:assert/strict";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
const load = (name) => g.server.ssrLoadModule(`/src/games/edition/${name}.ts`);
const { createEcology } = await load("ecology");
const { generateLandscape } = await load("landform");
const { reactiveCharge, thermalStep } = await load("placement");
const R = g.R,
  world = new R.World({ x: 0, y: 0 });
const ground = () => 0;
const open = () => true;

// Count the game's own physical outputs. Alternatives overlap and aliases are
// retained, so the counts are inventory, not a sum of distinct playable nouns.
function inventory() {
  const words = new Set([...g.nouns.keys(), ...g.courseNames]);
  const families = {
    flame: (p) => p.flame,
    cooling: (p) => p.cold,
    water: (p) => p.waterDrop || p.wet,
    hose: (p) => p.spray,
    charge: reactiveCharge,
    wind: (p) => p.airflow,
    magnetic: (p) => p.magnetic,
    heavy: (p) => p.heavy && !p.fixed,
    power: (p) => p.powerSource,
    light: (p) => p.glow,
    sound: (p) => p.noise,
    pollinator: (p) => p.pollinator,
    coating: (p) => p.applies || p.coating,
    cleaning: (p) => p.cleaner,
    repair: (p) => p.repairs,
  };
  const counts = {};
  for (const [role, resolve] of Object.entries({ racer: g.crossingPiece, maker: g.coursePiece })) {
    const row = Object.fromEntries(Object.keys(families).map((k) => [k, 0]));
    for (const name of words) {
      const p = resolve(name);
      if (!p || p.miniature || (p.pickupOnly && !p.waterDrop)) continue;
      for (const [family, test] of Object.entries(families)) if (test(p)) row[family]++;
    }
    counts[role] = row;
  }
  for (const family of Object.keys(families))
    assert(counts.racer[family] || counts.maker[family], family);
  console.log(words.size, "catalog names, grouped by physical stimulus");
  console.table(counts);
}

function source(word, x, y, creator = 0) {
  const piece = creator === null ? g.coursePiece(word) : g.crossingPiece(word);
  assert(piece, word);
  const body = world.createRigidBody(
    (piece.fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()).setTranslation(x, y),
  );
  world.createCollider(new R.ColliderDesc(g.geometry(piece)), body);
  return { ...piece, body, burning: piece.flame, creator: creator ?? undefined };
}
function fixture(features) {
  const sim = createEcology(features);
  const credited = new Set();
  const step = (items = [], count = 1, layer = ground) => {
    for (let t = 0; t < count; t++)
      sim.step(items, layer, (seat, item) => {
        assert.equal(seat, item.creator);
        credited.add(seat);
      });
  };
  return { ...sim, credited, step };
}

function village(seed) {
  const land = generateLandscape(seed);
  const snapshot = structuredClone(land);
  const sim = fixture(land.features);
  const house = sim.nodes.find(
    (n) =>
      n.kind === "building" &&
      sim.nodes.filter((t) => t.kind === "tree" && t.y === n.y && Math.abs(t.x - n.x) < 185)
        .length === 2,
  );
  assert(house, `village missing ${seed}`);
  const tree = sim.nodes.find((t) => t.y === house.y && t.x < house.x && t.x > house.x - 185);
  const other = sim.nodes.find((t) => t.y === house.y && t.x > house.x && t.x < house.x + 185);
  const torch = source("torch", tree.x - 6, tree.y - 40, 3);
  sim.step([torch]);
  assert.equal(tree.burn, 1);
  assert.equal(house.burn, 0);
  sim.step([], 47);
  assert.equal(house.burn, 0);
  sim.step();
  assert.equal(house.burn, 1);
  assert.equal(other.burn, 0);
  sim.step([], 48);
  assert.equal(other.burn, 1);
  sim.step([], 191);
  assert(tree.ruined && house.ruined && house.blast && !other.ruined);
  sim.step([], 13);
  assert(other.ruined);
  assert(sim.history.some((h) => h.id === other.id && h.effect === "blast" && h.from === house.id));
  assert.deepEqual([...sim.credited], [3]);
  sim.step([], 200);
  const stable = structuredClone(sim.nodes);
  sim.step([], 120);
  assert.deepEqual(sim.nodes, stable);
  const glue = source("glue", house.x, house.y - 20, 5);
  sim.step([glue]);
  assert(!house.ruined);
  assert.deepEqual([...sim.credited], [3, 5]);
  sim.reset();
  assert(!house.ruined && !tree.ruined && !other.ruined && !sim.history.length);
  assert.deepEqual(land, snapshot);
}

const tree = { x: 0, y: 0, width: 60, height: 160, id: 0, kind: "tree" };
const building = { ...tree, x: 165, id: 1, kind: "building" };
function concurrent(reverse) {
  const sim = fixture(reverse ? [building, tree] : [tree, building]);
  const items = ["torch", "fire", "wet rock", "ice", "electric eel", "loud car"].map((w, i) =>
    source(w, 0, -55, i),
  );
  sim.step(reverse ? items.reverse() : items, 60);
  const t = sim.nodes.find((n) => !n.id);
  assert(!t.burn && t.frost && t.wet && t.lit && t.shake && t.bloom);
  assert.deepEqual([...sim.credited].sort(), [2, 3, 4, 5]);
  return [sim.nodes.sort((a, b) => a.id - b.id), sim.history];
}

function suppression() {
  const sim = fixture([tree]);
  const [node] = sim.nodes;
  const torch = source("torch", 0, -40);
  for (const word of ["fire extinguisher", "fire truck"]) {
    sim.reset();
    const hose = source(word, -100, -40, 1);
    sim.step([torch, hose], 5);
    assert.equal(node.burn, 5, "unoperated hose");
    assert(!sim.aim(hose, ground, () => false, true), "blocked aim");
    assert(sim.aim(hose, ground, open, true));
    sim.step([torch, hose]);
    assert(node.wet && !node.burn && node.spray);
    sim.step([torch], 119);
    assert(!node.burn);
    sim.step([torch]);
    assert(node.burn);
  }
  const water = source("water", 0, -40, 2);
  sim.step([water]);
  assert(node.burn);
  water.spent = true;
  sim.step([water]);
  assert(!node.burn && node.wet);
  sim.step([water], 120);
  assert(!node.wet, "no repeated splash from spent pickup");
}

function materials() {
  const sim = fixture([tree, building]);
  const [t, b] = sim.nodes;
  const make = (w) => source(w, 0, -50);
  const torch = make("torch");
  sim.step([torch], 1, () => 1);
  sim.step([source("rain", 0, -50, null), source("collectible bomb", 0, -50, null)]);
  sim.step([{ ...torch, switchedOff: true }]);
  assert.equal(sim.history.length, 0);
  sim.step([make("mudflat"), torch]);
  assert(t.coating === "muddy" && !t.burn);
  sim.step([make("broom")]);
  assert(!t.coating);
  sim.step([make("oily plank"), torch], 80);
  assert(t.blast);
  sim.reset();
  sim.step([make("ice")]);
  const weight = make("anvil");
  sim.step([weight]);
  assert(!t.ruined);
  weight.body.setLinvel({ x: 0, y: 250 }, true);
  sim.step([weight]);
  assert(t.ruined);
  sim.step([make("tape")]);
  assert(!t.ruined);
  sim.step([make("magnet")]);
  assert(b.shake && !t.shake);
  sim.step([make("ambulance")]);
  assert(t.lit);
  sim.step([source("bee", 0, -40, null)]);
  assert(t.bloom);
  sim.reset();
  sim.step([source("bell", 0, -50, null)]);
  assert(t.shake && !sim.history[0].seats.length);
}

function wind() {
  const fan = source("fan", -100, -60);
  const torch = source("torch", 0, -50);
  const sim = fixture([tree, { ...building, x: 285 }]);
  const [t, b] = sim.nodes;
  fan.streams = Array(g.outlet(fan).count).fill(7);
  sim.step([fan, torch], 50);
  assert(!t.wind && !b.burn);
  fan.streams.fill(285);
  sim.step([fan]);
  assert(t.wind && !b.burn);
  sim.step([fan]);
  assert(b.burn);
}

function explosions() {
  const bomb = source("bomb", 0, -50, 2);
  const flame = source("fire", 0, -80, 1);
  const sim = fixture([tree, { ...building, x: 190 }]);
  const [t, b] = sim.nodes;
  for (let i = 0; i < 48; i++) {
    thermalStep([bomb, flame], ground);
    sim.step([bomb, flame]);
  }
  assert(bomb.burstTicks && t.blast && !b.blast);
  assert(sim.credited.has(2));
  sim.step([bomb], 13);
  assert(b.blast);
  const secondary = source("grenade", 190, -50, 4);
  sim.step([secondary], 13);
  assert(secondary.burstTicks, "landscape ignites another real charge");
}

// Start at the common edge, run off the bluff and release the direction at
// different points. No injected positions, item records, damage or credit.
function raceChain(shared, suppress) {
  const race = g.river(undefined, undefined, undefined, g.courseBounds, 3);
  try {
    race.lineUp();
    race.startRace();
    const { nodes, history } = race.ecology;
    const [house, first, second] = nodes;
    const stop = [first.x - 43, house.x, first.x - 112, second.x - 16, first.x - 80, first.x - 166];
    const { racers } = race;
    const run = (ticks) => {
      for (let t = 0; t < ticks; t++) race.race(idle);
    };
    for (let t = 0; t < 360; t++)
      race.race(
        idle.map((m, i) => ({
          ...m,
          direction: Number(racers[i].body.translation().x < stop[i]),
        })),
      );
    const onRoof = () =>
      Math.abs(racers[1].body.translation().y + 24 - (house.y - house.height)) < 2;
    assert(onRoof());
    assert(race.buildCrossing(0, "torch", shared));
    run(10);
    assert(first.burn && !house.burn);
    assert.deepEqual(history[0].seats, [0]);
    assert.deepEqual([...racers[0].assists], ["torch"]);
    if (suppress) {
      assert(race.buildCrossing(4, "fire extinguisher", false));
      run(6);
      assert.equal(racers[4].target?.word, "fire extinguisher");
      race.race(idle.map((m, i) => ({ ...m, use: i === 4 })));
      assert(first.wet && !first.burn && first.spray);
      assert.deepEqual(history.at(-1).seats, [4]);
      assert.deepEqual([...racers[4].assists], ["fire extinguisher"]);
      run(100);
      assert(onRoof() && !house.burn && !second.burn);
    } else {
      run(270);
      assert(onRoof() && house.burn && second.burn);
      run(120);
      assert(first.ruined && house.ruined && second.ruined);
      assert(
        Math.abs(racers[1].body.translation().y + 24 - house.y) < 2,
        "lost roof still supports P2",
      );
      assert.deepEqual(
        history.map((h) => h.effect),
        ["heat", "spread", "spread", "collapse", "detonate", "blast"],
      );
    }
    for (const [i, r] of racers.entries()) {
      assert.equal(r.solved.size, 0, "scenery alone cannot solve a route");
      assert.equal(r.assists.size, Number(i === 0 || (suppress && i === 4)));
    }
    return history;
  } finally {
    race.dispose();
  }
}

try {
  assert.deepEqual(raceChain(true, false), raceChain(false, false));
  raceChain(false, true);
  for (const seed of [
    0,
    1,
    72,
    71118,
    0xffffffff,
    ...Array.from({ length: 32 }, (_, i) => i * 239 + 5),
  ])
    village(seed);
  assert.deepEqual(concurrent(true), concurrent(false));
  suppression();
  materials();
  wind();
  explosions();
  inventory();
  console.log(
    "37 village chains, six-seat reversal, credit, suppression, wind, material and blast probes passed",
  );
} finally {
  world.free();
  await g.server.close();
}
