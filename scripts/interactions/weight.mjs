import assert from "node:assert/strict";
import { runtime } from "../item-qa/catalog.mjs";
import { idle } from "../item-qa/simulation.mjs";

const g = await runtime();
try {
  for (const [name, weight] of [
    ["light crate", "easy"],
    ["loose crate", "easy"],
    ["heavy crate", "hard"],
    ["anvil", "hard"],
    ["fixed crate", "impossible"],
    ["giant heavy crate", "impossible"],
  ]) {
    const piece = g.coursePiece(name);
    assert.equal(g.pickupWeight(piece), weight, name);
    assert.equal(g.pickupWeight(g.coursePiece(piece.name)), weight, name);
    for (const leader of [-1, 0, 5]) {
      const scene = g.river();
      try {
        scene.lineUp();
        scene.drop(piece, { x: 500, y: 120 });
        scene.startRace();
        const item = scene.props[0];
        const line = () =>
          scene.racers.forEach((r, i) => {
            r.body.setTranslation({ x: i === leader ? 446 : 434, y: 120 }, true);
          });
        line();
        scene.race(idle);
        line();
        const move = (take = false) => scene.race(idle.map((x) => ({ ...x, take, direction: -1 })));
        const owner = weight === "impossible" ? -1 : leader;
        move(true);
        for (let tick = 0; tick < 8; tick++) {
          move();
          for (const [i, r] of scene.racers.entries()) {
            assert.equal(r.cargo?.item === item, i === owner, name);
            const expected = i === owner && weight === "hard" ? -168 : -280;
            assert.ok(Math.abs(r.body.linvel().x - expected) < 0.1, name);
          }
        }
        if (owner >= 0) {
          move(true);
          assert.ok(!scene.racers[owner].cargo);
          assert.equal(scene.racers[owner].body.linvel().x, -280);
        }
      } finally {
        scene.dispose();
      }
    }
    console.log(name, weight, "passed");
  }
} finally {
  await g.server.close();
}
