// Six real bodies start at the edge. All movement, placement and device use
// goes through the race API except for the deliberate stale-ledger attack.
import assert from "node:assert/strict";
import "./check-studio-single-jump.mjs";
import "./item-qa/single-use.mjs";
import { groundY } from "../src/games/edition/landform.ts";
import { runtime } from "./item-qa/catalog.mjs";
import { idle } from "./item-qa/simulation.mjs";

const g = await runtime();
const right = { direction: 1 };
const up = { vertical: -1 };
const fly = { fly: true };
const dive = { vertical: 1, down: true };
const close = (a, b) => Math.abs(a - b) < 2;
// These fixtures use surveyed v11 contact coordinates. Current generated routes run in check-landscape-races.
function check(seed, test) {
  const scene = g.river(undefined, undefined, undefined, g.courseBounds, seed, false, 11);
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
  build(0, "equip gloves");
  build(1, "equip steps");
  build(3, "equip balloon");
  run(5);
  const pilots = [0, 1, 3];
  run(95, (i) => (pilots.includes(i) ? up : {}));
  assert(
    pilots.every((i) => floor(i) && !racers[i].gripping),
    "Up scaled the village",
  );
  build(0, "equip helicopter");
  build(1, "equip drone");
  run(6);
  const clearRoof = (i) => (position(i).y > rightTree.y - rightTree.height - 32 ? fly : {});
  const cross = (i) => (i === 2 ? right : pilots.includes(i) ? clearRoof(i) : {});
  assert(position(2).x < house.x - house.width / 2);
  run(85, cross);
  assert(Math.abs(position(2).x - house.x) < 12 && floor(2));
  assert(pilots.every((i) => !racers[i].gripping && position(i).y < house.y - 200));
  run(85, cross);
  assert(position(2).x > house.x + house.width / 2 && floor(2), "blocked at exit");
  run(155);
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
  run(12, (i) => (i <= 1 ? fly : {}));
  assert(floor(0) && floor(1), "A spent rotor restarted");
  build(0, "equip jetpack");
  build(1, "equip wing");
  run(6);
  run(89, (i) => (i <= 1 ? clearRoof(i) : {}));
  run(211);
  assert(roof(1, house) && floor(0), "only the repaired roof supports a landing");
}

function approachSlope({ run, build, position, racers }, flightTicks) {
  // Clear the opening ledge, release thrust and walk onto the hillside.
  build(0, "equip jetpack");
  run(12);
  run(120, (i) => (i === 0 ? right : {}));
  run(flightTicks, (i) => (i === 0 ? fly : {}));
  run(80);
  run(115, (i) => (i === 0 && position(i).x < 220 ? right : {}));
  run(110);
  assert(position(0).x >= 120 && position(0).x < 300);
  assert.equal(racers[0].solved.size, 0, "approach already solved the hill");
}

function hillside(context) {
  const { land, run, build, racers, position } = context;
  approachSlope(context, 131);
  const stairs = build(0, "escalator");
  const { x, y } = stairs.body.translation();
  assert(Math.abs(y + stairs.h / 2 - groundY(land, x, stairs.w - 0.01)) < 0.1);
  run(4);
  run(1, (i) => ({ use: i === 0, requestedDevice: stairs }));
  const before = position(0);
  assert.equal(racers[0].solved.size, 0, "boarding alone granted hill credit");
  run(31);
  assert(position(0).y < before.y - 12 && position(0).x > before.x);
  assert(racers[0].solved.has("hill"));
  assert(racers[0].solutions.has(stairs.useKey));
  assert(racers.slice(1).every((r) => !r.solved.size));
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
  assert(racers.every((r) => !r.finished));
}

function downhill(context) {
  const { build, run } = context;
  approachSlope(context, 131);
  const ball = build(0, "ball");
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
  run(51, () => ({ ...fly, ...right }));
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
  run(1800, (i, t) => ({ ...right, ...up, fly: i === 1, jump: i !== 1 && t % (47 + i) === 0 }));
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
  run(160, (i) => (i === 0 ? right : {}));
  assert(racers[0].assists.size, "fan must actually affect a rival");
  assert.equal(racers[0].solved.size, 0, "blowing a rival at spawn cannot cross a lake");
}

function lakeAlternatives({ racers, run, position, build, land }) {
  run(133, () => right);
  run(180);
  const start = position(0);
  for (const [i, word] of [
    "equip jetpack",
    "equip spring",
    "equip balloon",
    "equip wing",
    "equip swimsuit",
  ].entries())
    build(i, word);

  run(4);
  run(1, (i) => ({ use: i === 5 }));
  run(5);

  assert(!racers.some((r) => r.solved.size), "boarding or equipping is insufficient");
  run(120, (i) => (i === 5 ? {} : { ...right, vertical: i === 4 ? -1 : 0, fly: i < 4 }));
  for (const [i, r] of racers.entries()) {
    if (i === 5) assert.equal(r.solved.size, 0);
    else {
      assert(r.solved.has("lake"), `P${i + 1} missed lake`);
      assert(position(i).x > land.lake.left + 100);
      if (i < 4) assert(position(i).y < start.y, "aerial crossing");
    }
  }
}

try {
  check(1, function chalkWall({ scene, racers, position, run }) {
    run(16);
    assert(scene.buildCrossing(0, "climbing chalk", false));
    run(170, () => right);
    const base = position(0).y;
    assert.equal(racers[0].chalk?.doses, 1);
    run(200, (i, t) => {
      assert(!racers[i].chalkGrip && !racers[i].gripping && base - position(i).y < 90);
      return { ...right, ...up, jump: i % 2 === 0 && t % 5 === 0, fly: true };
    });
    assert.equal(racers[0].chalk?.doses, 1);
    assert(racers.every((r) => !r.solved.size));
  });
  check(9, function unpoweredLadder({ run, racers, build }) {
    run(133, () => right);
    run(180);
    const ladder = build(0, "ladder");
    run(5);
    run(1, () => ({ use: true, requestedDevice: ladder }));
    assert(
      racers.every((r) => r.mode?.kind !== "Climb"),
      "ladder granted grip",
    );
    run(120, (i, t) => ({ ...up, jump: i % 2 === 0 && t % 3 === 0 }));
    assert(racers.every((r) => !r.gripping && !r.solved.size));
  });
  check(1, function wallSpam({ build, position, racers, run }) {
    build(2, "equip wheel");
    build(3, "equip spring");
    build(4, "equip pole");
    run(170, () => right);
    const floor = position(0).y;
    const peak = racers.map(() => 0);
    run(950, (i, t) => {
      peak[i] = Math.max(peak[i], floor - position(i).y);
      const jump = i === 0 ? !t : t % [1, 2, 13, 7, 5, 17][i] === 0;
      const powered = i === 3 || i === 4;
      return {
        direction: i === 5 && t % 40 < 5 ? -1 : 1,
        jump: !powered && jump,
        fly: powered,
        vertical: powered || (i % 2 && !jump) ? 0 : -1,
        use: !powered && t % 2 === 0,
      };
    });
    for (const [i, max] of peak.entries()) {
      assert(max < [90, 90, 90, 400, 345, 90][i], `Extra jump or grip ${JSON.stringify(peak)}`);
      assert(!racers[i].gripping && position(i).x < 8);
    }
    assert(peak[3] > 330 && peak[4] > 300, "legal powered launches still work");
  });
  check(3, function reverseWall({ position, racers, run, build }) {
    // Drop off the starting ledge and try to shimmy back up its other side.
    run(370, (i) => (position(i).x < 95 ? right : {}));
    run(60, () => ({ direction: -1 }));
    const floor = position(0).y;
    run(700, (i, t) => {
      assert(!racers[i].gripping && floor - position(i).y < 90 && position(i).x > 58);
      return {
        direction: -1,
        jump: t % (3 + i) === 0,
        vertical: -1,
        down: i % 2 && !(t % 11),
        dropPressed: !(t % 11),
      };
    });
    build(0, "equip gloves");
    build(1, "equip steps");
    run(110, (i, t) => {
      assert(!racers[i].gripping && floor - position(i).y < 90);
      return { ...up, ...fly, direction: -1, jump: t % 5 === 0 };
    });
    build(0, "equip jetpack");
    run(6);
    run(75, (i) => ({ direction: -1, fly: i === 0 }));
    assert(position(0).y < floor - 200 && racers.every((r) => !r.gripping));
    assert(racers.slice(1).every((_, i) => close(position(i + 1).y, floor)));
    // Switching midair must cut thrust without arming a fresh jump.
    build(0, "equip spring");
    run(6);
    const at = position(0).y;
    run(155, (_, t) => ({ ...up, jump: t % 2 === 0, direction: -1 }));
    assert(!racers[0].gripping && position(0).y > at);
  });
  check(243, function bareFeatures({ position, run, racers }) {
    // Jump over the raised lip before walking to the village.
    run(330, (i, t) =>
      position(i).x < [170, 290, 408][i % 3] ? { ...right, jump: t === 75 } : {},
    );
    const floor = position(0).y;
    run(480, (i, t) => {
      assert(!racers[i].gripping && floor - position(i).y < 90);
      return { ...up, jump: i < 3 ? !t : !(t % 7) };
    });
  });
  check(9, distantEffects);
  check(9, function sharedStairs({ run, racers, build, position }) {
    run(133, () => right);
    run(180);
    const stairs = build(0, "stairs");
    run(5);
    run(1, () => ({ use: true, requestedDevice: stairs }));
    assert.equal(racers[0].mode?.kind, "Climb");
    assert(racers.slice(1).every((r) => !r.mode));
    const foot = position(0);
    run(12, () => up);
    assert.equal(racers[0].mode?.progress, 0, "Up climbed the stairs");
    run(12, () => ({ jump: true }));
    assert.equal(racers[0].mode?.progress, 0, "Jump climbed the stairs");
    assert(close(position(0).y, foot.y));
    assert(racers.every((r) => !r.solved.size));
    run(12, () => right);
    assert(position(0).x > foot.x + 10 && position(0).y < foot.y - 10, "walk on shallow stairs");
    assert(racers.slice(1).every((r) => !r.mode && !r.solved.size));
  });
  check(9, function idleStairs({ scene, run, racers }) {
    run(133, (i) => (i === 0 ? right : {}));
    run(180);
    assert(scene.buildCrossing(0, "stairs", false));
    run(4);
    run(1, (i) => ({ use: !i }));
    run(5);
    assert.equal(racers[0].mode?.kind, "Climb");
    assert.equal(racers[0].solved.size, 0);
  });
  check(9, lakeAlternatives);
  check(3, sharedVillage);
  check(243, function roofContact({ run, position, racers, build }) {
    // Fly above the same roof, then let all six land and only alternate seats drop.
    // Jump over the raised lip before walking to the village.
    run(320, (i, t) => (position(i).x < 298 + i * 2 ? { ...right, jump: t === 75 } : {}));
    run(25);
    for (const [i, tool] of ["helicopter", "drone", "wing", "fan", "jetpack", "balloon"].entries())
      build(i, `equip ${tool}`);
    run(6);
    run(183, (i) => (position(i).y > -1768 ? fly : {}));
    run(235);
    assert(
      racers.every((_, i) => close(position(i).y, -1767)),
      "lost roof on descent " +
        JSON.stringify(racers.map((r, i) => [...r.tools.keys(), position(i)])),
    );
    run(132, (i, t) => (i % 2 ? { ...dive, dropPressed: t === 0 } : {}));
    assert(racers.every((_, i) => close(position(i).y, i % 2 ? -1444 : -1767)));
  });
  check(1, downhill);
  check(1, hillside);
  check(40, function uphillJump(context) {
    const { position, run } = context;
    approachSlope(context, 209);
    const foot = position(0);
    run(18, (i, t) => ({ ...right, jump: i === 0 && t === 0 }));
    assert(position(0).y < foot.y - 30, "uphill jump swallowed");
  });
  check(1, staleProgress);
  check(9, swim);
  check(9, steerFlight);
  check(9, unrelatedGear);
} finally {
  await g.server.close();
}
