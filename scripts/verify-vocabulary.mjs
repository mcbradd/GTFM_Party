import assert from "node:assert/strict";
import { raceScores } from "../src/core/raceScores.ts";
import { briefs, orderOf } from "../src/games/edition/vocabulary.ts";

const response =
  (trigger, effect) =>
  ({ piece }) =>
    assert(
      piece.objectSpec.rules.some(([t, , e]) => t === trigger && e === effect),
      trigger + " must cause " + effect,
    );
// Every declared requirement has to execute. Unknown requirements cannot pass.
export const checks = new Map([
  ["grip", ({ piece }) => assert.equal(piece.friction, 3)],
  ["rebound", ({ piece }) => assert(piece.bouncy)],
  ["slide", ({ piece }) => assert.equal(piece.friction, 0)],
  ["oil", ({ piece }) => assert.equal(piece.coating, "oily")],
  ["updraft", response("wind", "lift")],
  [
    "elevator",
    (ctx) => {
      response("charge", "lift")(ctx);
      response("sound", "drop")(ctx);
    },
  ],
  ["warning", response("near", "brake")],
  ["canopy", response("wind", "glide")],
  ["drive", response("near", "east")],
  ["spring", response("near", "lift")],
  [
    "inherit",
    ({ piece, parent }) => {
      assert.deepEqual(piece.objectSpec.rules, parent.objectSpec.rules);
      assert.deepEqual(piece.objectSpec.tests, parent.objectSpec.tests);
      assert.equal(piece.material, parent.material);
      assert.notEqual(piece.objectSpec.idle, parent.objectSpec.idle);
    },
  ],
]);
export async function verifyVocabulary(server) {
  const load = (name) => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { coursePiece, communityAdjectives, communityObjects } = await load("words");
  const { river } = await load("river");
  const { courseHash, openRace } = await load("raceLink");
  // Both simultaneous submissions and later attempts use the host's
  // ordered build path. A failed phrase must not consume any free words.
  for (const first of [0, 5]) {
    const scene = river();
    try {
      scene.lineUp();
      const other = 5 - first;
      assert(scene.buildCrossing(first, "Blue Flying Car"));
      for (const phrase of [
        "large cars",
        "sedan",
        "blue truck",
        "hovering truck",
        "blue flying truck",
      ])
        assert(!scene.buildCrossing(other, phrase), phrase);
      assert(!scene.buildCrossing(first, "car"));
      assert.equal(scene.buildsBySeat[other].length, 0);
      assert(scene.buildCrossing(other, "large red rock"));
      assert(!scene.buildCrossing(2, "giant crate"));
      assert(scene.buildCrossing(2, "green crate"));
      assert(scene.buildCrossing(first, "rocket boots"));
      for (const phrase of [
        "jet belt",
        "jump jets",
        "jet shoes",
        "rocket skates",
        "shoes",
        "boots",
        "jet pack",
        "rocket",
        "jet",
        "yellow shoe",
      ])
        assert(!scene.buildCrossing(other, phrase), phrase);
      assert(scene.buildCrossing(other, "yellow plank"));
      assert(scene.buildCrossing(first, "parachute"));
      assert(!scene.buildCrossing(other, "reserve parachute"));
    } finally {
      scene.dispose();
    }
  }
  for (const [first, ...variants] of [
    ["shoe", "sneakers", "boot", "large boots", "jet boots", "equip sneakers"],
    [
      "equip bike",
      "bike",
      "cargo bicycle",
      "motorcycle",
      "motorized scooter",
      "rocket bike",
      "quad bike",
      "unicycle",
      "equip cycle",
    ],
    ["equip ball", "equip trampoline", "equip spring"],
    [
      "grappling hook",
      "equip gloves",
      "equip claws",
      "tether",
      "pitons",
      "rope gun",
      "ascender",
      "ice axe",
      "climbing rope",
      "harpoon",
    ],
    ["speedboat", "raft", "boat", "kayak", "canoe", "sailboat", "ship", "houseboat", "equip boat"],
    ["equip fan", "hand fan", "ceiling fan", "fan", "drone", "helicopter", "equip propeller"],
    ["plank", "bridge", "road", "platform"],
    ["coffee", "apple", "milk", "bread"],
    ["parachute", "umbrella", "wings"],
  ]) {
    for (const other of variants) {
      for (const pair of [
        [first, other],
        [other, first],
      ]) {
        const scene = river();
        try {
          scene.lineUp();
          assert(scene.buildCrossing(0, pair[0]), pair[0]);
          assert(!scene.buildCrossing(1, pair[1]), pair.join(" / "));
          assert.equal(scene.buildsBySeat[1].length, 0);
        } finally {
          scene.dispose();
        }
      }
    }
  }
  const idle = Array.from({ length: 6 }, () => ({
    direction: 0,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
  }));
  for (const key of orderOf(briefs)) {
    const brief = briefs.get(key);
    const adjective = key.startsWith("adjective-");
    const name = key.split("-").slice(1).join(" ");
    if (!(adjective ? communityAdjectives : communityObjects).has(name)) continue;
    const phrase = adjective ? name + " crate" : name;
    const piece = coursePiece(phrase);
    assert(piece?.fixed, phrase);
    const parent = brief.parent && coursePiece(brief.parent.replaceAll("-", " "));
    for (const requirement of brief.checks) {
      const validate = checks.get(requirement);
      assert(validate, "Unimplemented requirement " + requirement);
      await validate({ piece, parent, server, river, coursePiece });
    }
    if (adjective) {
      const edited = coursePiece(name, coursePiece("crate"));
      assert.equal(edited.word, piece.word);
      assert.deepEqual(new Set(edited.modifiers), new Set(piece.modifiers));
      for (const field of ["friction", "bouncy", "pattern", "coating"])
        assert.equal(edited[field], piece[field]);
      assert(piece.pattern);
      for (const noun of ["crate", "plank", "shirt"]) {
        const modified = coursePiece(name + " " + noun);
        const explicit = coursePiece(communityAdjectives.get(name).join(" ") + " " + noun);
        for (const field of ["friction", "bouncy", "pattern", "coating"])
          assert.equal(modified[field], explicit[field], field);
      }
    }
    if (brief.adjective || parent) {
      const source = parent || coursePiece(brief.adjective + " crate");
      for (const field of ["friction", "bouncy", "pattern", "coating"])
        assert.equal(piece[field], source[field], key + " " + field);
    }
    const scene = river();
    try {
      scene.lineUp();
      assert(
        openRace(scene, courseHash([scene.terrain.index, null, [[piece.name, 500, 190]]])),
        phrase + " course round trip",
      );
      assert.equal(scene.props[0].name, piece.name);
      const spans = [
        "plank",
        "equip wheel",
        "equip bike",
        "equip shoe",
        "equip ski",
        "equip brake",
      ];
      for (const [seat, span] of spans.entries()) assert(scene.buildCrossing(seat, span));
      scene.startRace();
      for (const runner of scene.racers)
        runner.body.setTranslation({ x: 500, y: 190 - piece.h / 2 - 24 }, true);
      for (let t = 0; t < 12; t++) scene.race(idle);
      const velocity = scene.racers[0].body.linvel();
      assert(Number.isFinite(velocity.y));
      if (piece.bouncy || piece.launchSpeed) {
        assert.equal(
          scene.racers.filter((r) => r.body.linvel().y < -200).length,
          1,
          "one rebound per item class",
        );
      } else for (const runner of scene.racers) assert.deepEqual(runner.body.linvel(), velocity);
      if (adjective && piece.bouncy) assert(velocity.y < 0, "first user rebound");
      // Independent, nonexclusive completion on a common legal tick.
      for (const runner of scene.racers) {
        runner.body.setTranslation({ x: scene.flag.x, y: scene.startPoint.y }, true);
        runner.body.setLinvel({ x: 0, y: 0 }, true);
      }
      for (let tick = 0; tick < 280; tick++)
        scene.race(idle.map((input) => ({ ...input, jump: tick % 90 === 10 })));
      assert(scene.racers.every((r) => r.finished));
      for (let maker = 0; maker < 6; maker++) {
        assert.deepEqual(
          raceScores(
            maker,
            scene.racers.map((r) => (r.finished ? 2400 : null)),
          ),
          idle.map((_, i) => Number(i === maker)),
        );
        assert.equal(
          raceScores(
            maker,
            idle.map(() => null),
          )[maker],
          -5,
        );
      }
    } finally {
      scene.dispose();
    }
    console.log("Functional word", key, brief.checks.join(", "));
  }
}
