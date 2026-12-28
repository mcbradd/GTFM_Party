import assert from "node:assert/strict";
import { runtime } from "./catalog.mjs";
import { idle } from "./simulation.mjs";

const g = await runtime();
const scene = g.river(undefined, undefined, undefined, g.courseBounds, 9);
try {
  scene.lineUp();
  scene.startRace();
  assert(scene.buildCrossing(0, "equip jetpack", true));
  assert(!scene.buildCrossing(1, "equip jetpack", false));
  assert(scene.buildCrossing(2, "equip spring", true));
  const run = (n, fly = false) => {
    for (let t = 0; t < n; t++)
      scene.race(idle.map((keys, i) => ({ ...keys, fly: fly && (i === 0 || i === 2) })));
  };
  run(60);
  const launches = [];
  for (let i = 0; i < 3; i++) {
    run(1, true);
    launches.push([0, 2].map((s) => scene.racers[s].body.linvel().y));
    run(220);
  }
  console.log("Single activation", launches);
  assert(launches[0].every((y) => y < -700));
  assert(
    launches
      .slice(1)
      .flat()
      .every((y) => y > -50),
  );
} finally {
  scene.dispose();
}

const sandbox = g.river(undefined, undefined, undefined, g.courseBounds, 0, true);
try {
  sandbox.lineUp();
  assert.equal(sandbox.buildCrossing(0, "chest with apple and red apple", true), false);
  assert.equal(sandbox.buildCrossing(1, "apple", true), true);
  assert.equal(sandbox.buildCrossing(2, "red apple", true), false);
  const request = (text) => {
    const first = g.sandboxPiece(text);
    assert(first, text);
    const result = g.sandboxRequest(first);
    assert(result, text);
    return result.claims;
  };
  const conflict = (text) => sandbox.words.conflicts(request(text));
  for (const list of ["tiny book, red apple", "tiny book, pear", "tiny book, chest with apple"]) {
    assert.equal(conflict(list)[0]?.seat, 1, list);
    assert.equal(sandbox.buildCrossing(3, list, true), false);
  }
  for (const list of ["tiny book, red book", "crate, box", "chest with pear and red pear"]) {
    assert.equal(conflict(list)[0]?.seat, null, list);
    assert.equal(sandbox.buildCrossing(4, list, true), false);
  }
  assert.deepEqual(conflict("red tiny brick, red tiny drum"), []);
  assert(sandbox.buildCrossing(0, "a dog, a cat and a ball", true));
  assert.equal(sandbox.buildCrossing(3, "tiny dog", true), false);
  assert(sandbox.buildCrossing(5, "red tiny brick, red tiny drum", true));
  sandbox.setSandboxSeat(5, false);
  sandbox.setSandboxSeat(5, true);
  for (let seat = 0; seat < 6; seat++) {
    assert.equal(sandbox.buildCrossing(seat, "tiny light brick", true), false);
    assert.equal(conflict("green drum")[0]?.seat, 5);
  }
} finally {
  sandbox.dispose();
}
const solo = g.river();
try {
  const start = solo.startPoint,
    spring = g.describe("fixed spring");
  const x = start.x + 40,
    y = start.y - 10;
  solo.drop(spring, { x, y });
  const pad = solo.props[0];
  solo.hero.setTranslation({ x, y: y - pad.h / 2 - 28 }, true);
  const restore = solo.freeze();
  for (let i = 0; i < 60 && !pad.usedParts?.length; i++) solo.step(0, false);
  assert.deepEqual(pad.usedParts, ["launch"]);
  restore();
  assert.deepEqual(solo.props[0].usedParts, ["launch"]);
  assert.ok(solo.activate(solo.props[0]));
  restore();
  assert.equal(solo.activate(solo.props[0]), false);
} finally {
  solo.dispose();
  await g.server.close();
}
