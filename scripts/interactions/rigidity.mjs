import assert from "node:assert/strict";
import { runtime } from "../item-qa/catalog.mjs";

const g = await runtime();
function check(entity) {
  assert.ok(
    Number.isInteger(entity.rigidity) && entity.rigidity >= 0 && entity.rigidity <= 10,
    entity.name ?? entity.kind ?? "missing rigidity",
  );
}
try {
  let count = 0;
  for (const name of g.courseNames) {
    const piece = g.coursePiece(name);
    if (!piece) continue;
    check(piece);
    if (piece.miniature) check(piece.miniature);
    count++;
  }
  console.log(count, "placeable catalog entries checked");
  const { toolNames, hooks } = await g.server.ssrLoadModule("/src/games/edition/raceTools.ts");
  for (const word of [...toolNames.keys(), ...hooks]) {
    const item = g.crossingPiece(toolNames.has(word) ? "equip " + word : word);
    check(item);
    const source = g.coursePiece(word);
    if (source) assert.equal(item.rigidity, source.rigidity, word);
  }
  assert.equal(g.crossingPiece("equip spring").rigidity, 5);
  const scene = g.river(undefined, undefined, undefined, g.courseBounds);
  try {
    scene.lineUp();
    const expected = [];
    for (const [value, names] of [
      [0, ["gas", "gases", "gasses", "steam", "air", "oxygen", "cloud"]],
      [
        5,
        [
          "rubber",
          "spring",
          "springs",
          "steel spring",
          "cushion foam",
          "rubber ball",
          "rubber boat",
          "rubber raft",
          "spring washer",
          "flexible plank",
        ],
      ],
      [8, ["wooden ball"]],
      [
        10,
        [
          "forged steel",
          "solid rock",
          "concrete",
          "steel block",
          "steel pan",
          "steel drum",
          "rigid plank",
        ],
      ],
    ]) {
      for (const name of names) {
        const piece = g.coursePiece(name);
        assert.equal(piece?.rigidity, value, name);
        const restored = g.coursePiece(piece.name);
        assert.equal(restored?.rigidity, value, piece.name);
        scene.drop(restored, { x: expected.length * 150, y: 100 });
        expected.push(value);
      }
    }
    scene.startRace();
    assert.deepEqual(
      scene.props.map((p) => p.rigidity),
      expected,
    );
    assert.equal(scene.racers.length, 6);
    const { ledges, shelves, path } = scene.terrain;
    for (const entity of [
      ...scene.racers,
      ...ledges,
      ...shelves,
      ...path.solids,
      path.creek,
      scene.flag,
    ])
      check(entity);
    console.log("Six racers, terrain and restored course pieces passed");
  } finally {
    scene.dispose();
  }
} finally {
  await g.server.close();
}
