// Six real bodies start at the edge. All movement, placement and device use
// goes through the race API except for the deliberate stale-ledger attack.
import assert from "node:assert/strict";
import { groundY } from "../src/games/edition/landform.ts";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
const right = { direction: 1 };
const up = { vertical: -1 };
const dive = { vertical: 1, down: true };
const close = (a, b) => Math.abs(a - b) < 2;
function check(seed, test) {
  const scene = g.river(undefined, undefined, undefined, g.courseBounds, seed);
  try {
    scene.lineUp();
    scene.startRace();
    const {
      racers,
      terrain: { landscape: land },
    } = scene;
    assert.equal(racers.length, 6);
    const position = (i) => racers[i].body.translation();
    function run(ticks, move = () => ({})) {
      for (let t = 0; t < ticks; t++)
        scene.race(idle.map((keys, i) => ({ ...keys, ...move(i, t) })));
    }
    function build(i, word) {
      assert(scene.buildCrossing(i, word, true), word);
      const item = scene.buildsBySeat[i].at(-1);
      assert.equal(item.creator, i);
      return item;
    }
    test({ scene, land, racers, position, run, build });
    for (const r of racers) {
      const { x, y } = r.body.translation();
      assert(x >= land.left && x <= land.right && y >= land.top && y <= land.bottom);
    }
    console.log("Passed", test.name, "on seed", seed);
  } finally {
    scene.dispose();
  }
}

function sharedVillage({ scene, racers, position, run, build }) {
  const [house, left, rightTree] = scene.ecology.nodes;
  const roof = (i, node) => close(position(i).y + 24, node.y - node.height);
  const floor = (i) => close(position(i).y + 24, house.y);
  const stops = [left.x, house.x, left.x - 66, rightTree.x, house.x - 100, house.x - 5];
  run(370, (i) => (position(i).x < stops[i] ? right : {}));
  assert(roof(0, left) && roof(1, house) && roof(5, house));
  run(100, (i, t) => (i <= 1 ? { ...dive, dropPressed: t === 0 } : {}));
  assert(floor(0) && floor(1) && roof(5, house), "down must only release its own seat");
  const cross = (i) => (i === 2 ? right : [0, 1, 3].includes(i) ? up : {});
  assert(position(2).x < house.x - house.width / 2);
  run(85, cross);
  assert(Math.abs(position(2).x - house.x) < 12 && floor(2));
  assert(racers[0].gripping && racers[1].gripping && racers[3].gripping);
  run(85, cross);
  assert(position(2).x > house.x + house.width / 2 && floor(2), "blocked at exit");
  run(60);
  assert(roof(0, left) && roof(1, house) && roof(3, rightTree) && roof(5, house));
  const torch = build(4, "torch");
  run(390);
  assert(house.ruined && left.ruined && rightTree.ruined);
  assert(
    racers.every((_, i) => floor(i)),
    "phantom roof",
  );
  run(1, (i) => ({ use: i === 4 }));
  assert(!torch.burning);
  build(5, "glue");
  run(20);
  assert(!house.ruined && !house.burn);
  run(300, (i) => (i <= 1 ? up : {}));
  assert(roof(1, house) && floor(0), "repair must restore only the intended climb");
}

function hillside({ land, run, build, racers }) {
  run(440, () => ({ ...right, ...up }));
  run(95);
  const stairs = build(0, "ladder");
  const { x, y } = stairs.body.translation();
  assert(Math.abs(y + stairs.h / 2 - groundY(land, x, stairs.w - 0.01)) < 0.1);
  run(4);
  run(1, i => ({use: i === 0}));
  run(25, i => i === 0 ? up : {});
  assert(racers[0].solved.has("hill"));
}

function staleProgress({ land, scene, racers, run }) {
  // Corrupt only the public progress and simulate contact with the goal.
  // The finish must independently check the private creation records.
  for (const word of ["equip fan", "equip swimsuit", "equip bike"])
    assert(scene.buildCrossing(0, word, false));
  run(10);
  const at = { x: land.finish.x + 80, y: land.finish.y - 24 };
  for (const r of racers) {
    for (const c of land.challenges) r.solved.add(c.kind);
    for (const item of scene.buildsBySeat[0]) r.solutions.add(item.useKey);
    r.body.setTranslation(at, true);
  }
  run(10);
  assert(racers.every(r => !r.finished));
}

function downhill({ build, run }) {
  run(440, () => ({ ...right, ...up }));
  run(30);
  const ball = build(1, "ball");
  assert(ball.round && !ball.fixed);
  const before = ball.body.translation();
  run(180);
  const after = ball.body.translation();
  assert(after.x > before.x + 140 && after.y > before.y + 45);
  assert(ball.body.angvel() > 4 && ball.body.linvel().x > 150, "ball must roll, not teleport");
}

function swim({ land, position, run, racers }) {
  const { lake } = land;
  run(198, () => right);
  assert(position(0).x > lake.left && position(0).x < lake.right);
  const split = (i) => (i === 0 ? dive : i === 1 ? up : {});
  run(100, split);
  assert(racers[0].swimming && racers[2].swimming);
  assert(
    position(0).y > position(2).y + 80 && position(2).y > position(1).y + 60,
    "dive vs sink vs swim",
  );
  run(220, split);
  assert(close(position(0).y + 24, lake.floor) && close(position(2).y + 24, lake.floor));
  run(130, (i) => (i === 2 ? up : {}));
  assert(position(2).y < lake.water && close(position(0).y + 24, lake.floor));
}

function steerFlight({ build, run, position }) {
  build(0, "equip jetpack");
  build(1, "equip wing");
  run(10);
  const start = position(0);
  run(1, () => ({ ...up, ...right, jump: true }));
  run(50, () => right);
  const peak = position(0);
  assert(
    peak.x > start.x + 80 && peak.y < position(1).y - 100 && position(1).y < position(2).y - 60,
  );
  run(25, () => ({ direction: -1 }));
  assert(position(0).x < peak.x - 45 && position(0).y < peak.y - 100);
}

function unrelatedGear({ racers, land, position, run, build }) {
  for (const word of ["boots", "bike", "car", "wheel", "kite", "sail", "anchor"]) {
    build(0, `equip ${word}`);
    run(5);
  }
  build(1, "equip jetpack");
  run(8);
  run(1800, (i, t) => ({ ...right, ...up, jump: t % (47 + i) === 0 }));
  const lake = land.challenges[0];
  assert.equal(lake.kind, "lake");
  assert(racers[0].assists.size >= 3, "probe must use multiple unrelated creations");
  assert(racers[0].solved.size === 0 && position(0).x < lake.right);
  for (const [i, r] of racers.entries()) {
    assert(!r.finished && r.solved.size <= (i === 1 ? 1 : 0));
    const missing = land.challenges.find((c) => !r.solved.has(c.kind));
    assert(position(i).x <= missing.right);
  }
}

function distantEffects({ racers, run, build }) {
  build(0, "fan");
  run(3);
  run(160, i => i === 0 ? right : {});
  assert(racers[0].assists.size, "fan must actually affect a rival");
  assert.equal(racers[0].solved.size, 0, "blowing a rival at spawn cannot cross a lake");
}

function lakeAlternatives({ racers, run, position, build, land, scene }) {
  run(133, () => right);
  run(180);
  const start = position(0);
  for (const [i, word] of ["equip jetpack", "equip spring", "equip balloon",
    "equip wing", "equip swimsuit"].entries()) build(i, word);

  run(4);
  run(1, i => ({ use: i === 5 }));
  run(5);

  assert(!racers.some(r => r.solved.size), "boarding or equipping is insufficient");
  run(120, (i, t) => i === 5 ? {} : { ...right, ...up, jump: i < 4 && !t });
  for (const [i, r] of racers.entries()) {
    if (i === 5) assert.equal(r.solved.size, 0);
    else {
      assert(r.solved.has("lake"), "P" + (i+1) + " missed lake");
      assert(position(i).x > land.lake.left + 100);
      if (i < 4) assert(position(i).y < start.y, "aerial crossing");
    }
  }
}

try {
  check(9, distantEffects);
  check(9, function idleStairs({scene, run, racers}) {
    run(133, i => i === 0 ? right : {});
    run(180);
    assert(scene.buildCrossing(0, "stairs", false));
    run(4);
    run(1, i => ({ use: !i }));
    run(5);
    assert.equal(racers[0].mode?.kind, "Climb");
    assert.equal(racers[0].solved.size, 0);
  });
  check(9, lakeAlternatives);
  check(3, sharedVillage);
  check(243, function roofContact({run, position, racers}) {
    // With a jump into this climb, feet can travel 1.016 units
    // through the surface during the step before the solver reacts.
    run(320, i => position(i).x < 298 + i * 2 ? right : {});
    run(25);
    run(183, (_, t) => ({...up, jump: t === 0}));
    run(115);
    assert(racers.every((_, i) => close(position(i).y, -1767)), "lost roof on descent");
    run(132, (i, t) => i % 2 ? { ...dive, dropPressed: t === 0 } : {});
    assert(racers.every((_, i) => close(position(i).y, i % 2 ? -1444 : -1767)));
  });
  check(1, downhill);
  check(1, hillside);
  check(40, function uphillJump({ position, run }) {
    run(720, () => position(0).x < 120 ? { ...right, ...up } : right);
    const foot = position(0);
    assert(foot.x >= 120 && foot.x < 300, JSON.stringify(foot));
    run(18, (i, t) => ({...right, jump: i === 0 && t === 0}));
    assert(position(0).y < position(1).y - 30, "uphill jump swallowed");
  });
  check(1, staleProgress);
  check(9, swim);
  check(9, steerFlight);
  check(9, unrelatedGear);
} finally {
  await g.server.close();
}
