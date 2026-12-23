import { createServer } from "vite";

// Preserve module initialization order.

import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { demand, objectDelivery, priority } from "./object-queue.ts";
import { reservations } from "./stories.ts";

// Preserve module initialization order.

import { objectSpec, react, stimuli } from "../src/games/edition/objects.ts";
import { briefs, definition, orderOf } from "../src/games/edition/vocabulary.ts";
import { confirmed, evidence } from "./word-evidence.ts";

await R.init();
const now = new Date().toISOString();
const comment = (login, body, id = 1) => ({
  user: { login },
  body,
  id,
  created_at: now,
  updated_at: now,
});
const newcomer = comment("first-time-user", "/missing adjective greased");
const votes = demand([newcomer, newcomer, comment("other", "/missing shoe")]);
assert.equal(votes.get("adjective-greased").size, 1);
const queue = priority(briefs, new Set(), votes);
assert(!queue.some((r) => r.key === "object-shoe"));
const rubber = queue.find((r) => r.key === "adjective-rubberized");
assert(rubber.unlocks.includes("object-shoe") && rubber.downstream.includes("object-boot"));
assert.equal(rubber.votes, 1);
// Confidence precedes fan-out and popularity. Specialty filters retain order.
const verifiedWords = new Set(["object-shirt", "object-building", "adjective-rubberized"]);
const sample = new Map(
  [
    ...verifiedWords,
    "adjective-greased",
    "object-pedal",
    "object-sign",
    "object-shoe",
    "object-boot",
    "object-glove",
    "object-tank-top",
  ].map((key) => [key, briefs.get(key)]),
);
const byConfidence = priority(sample, verifiedWords, demand([comment("fan", "/missing glove")]));
const position = (key) => byConfidence.findIndex((r) => r.key === key);
assert.equal(byConfidence[0].key, "adjective-greased");
assert.equal(byConfidence[0].confidence.level, "High");
assert.equal(byConfidence.find((r) => r.key.startsWith("object-")).key, "object-tank-top");
assert(position("object-shoe") > position("object-tank-top"));
assert(position("object-shoe") < position("object-sign"));
assert(position("object-glove") > position("object-sign"));
assert(byConfidence.every((r) => r.confidence.reason.trim() && r.confidence.level !== "Unrated"));
assert(
  !byConfidence.some((r) => r.key === "object-boot"),
  "confidence cannot replace a prerequisite",
);
const example = (parent, adjective) => ({
  goal: "fixture",
  checks: ["fixture"],
  parent,
  adjective,
});
const plan = new Map([
  ["object-root", example()],
  ["adjective-soft", example()],
  ["object-left", example("root")],
  ["object-right", example("root", "soft")],
  ["object-tip", example("left", "soft")],
]);
const [best] = priority(plan, new Set(), new Map());
assert.equal(best.confidence.level, "Unrated");
assert.deepEqual([best.key, best.unlocks.length, best.downstream.length], ["object-root", 1, 3]);
assert.deepEqual(priority(plan, new Set(["object-root", "object-left"]), new Map())[0].unlocks, [
  "object-right",
  "object-tip",
]);
assert.throws(() => orderOf(new Map([["object-loop", example("loop")]])), /Cyclic/);
const noLeft = priority(plan, new Set(), new Map(), (key) => key !== "object-left");
assert(!noLeft.some((row) => row.downstream.includes("object-tip")));
const proof = evidence();
assert(confirmed(proof).has("object-shirt"));
assert(!confirmed({ ...proof, "object-shirt": "stale" }).has("object-shirt"));
const assignment = comment(
  "github-actions[bot]",
  "/assign first-time-user adjective-greased\nconfirmed",
  2,
);
assert.equal(reservations([assignment]).get("adjective-greased")?.login, "first-time-user");
assert.equal(reservations([comment("other", assignment.body)]).size, 0);
assert.equal(reservations([assignment], Date.now() + 14400001).size, 0);
assert.throws(() => objectSpec(["fabric", 9000]));
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { communityObjects, coursePiece, courseNames, describe } = await server.ssrLoadModule(
    "/src/games/edition/words.ts",
  );
  const { verifyVocabulary } = await import("./verify-vocabulary.mjs");
  await verifyVocabulary(server);
  const { river, canCut } = await server.ssrLoadModule("/src/games/edition/river.ts");
  assert(communityObjects.size > 0);
  const shirt = communityObjects.get("shirt");
  const inherited = definition([72, 44, "#3c8bc3", shirt.active, shirt.idle], shirt);
  assert.deepEqual(inherited.rules, shirt.rules);
  assert.deepEqual(inherited.tests, shirt.tests);
  assert.equal(inherited.material, shirt.material);
  assert.equal(inherited.w, 72);
  assert.throws(() => definition([72, 44, "#3c8bc3", shirt.active, shirt.idle]));
  // Use the same validation path as Studio with no membership or write permission.
  const payload = ["slippery", "oily", "striped"];
  const delivery = comment(
    "first-time-user",
    "/deliver adjective-greased " + JSON.stringify(payload),
    3,
  );
  const thread = [newcomer, assignment, delivery];
  const verified = objectDelivery(delivery, thread, new Set());
  assert.equal(verified.file, "adjectives/greased.json");
  assert.deepEqual(JSON.parse(verified.content), payload);
  const impostor = comment("other", delivery.body, 4);
  assert.throws(() => objectDelivery(impostor, [...thread, impostor]), /active object assignment/);
  assert.throws(
    () => objectDelivery(delivery, [assignment, { ...delivery, updated_at: "edited" }]),
    /new comment/,
  );
  const unsafe = comment("first-time-user", "/deliver object-../../src/main.ts []", 5);
  assert.throws(() => objectDelivery(unsafe, [assignment, unsafe]));
  console.log("First-time submission accepted, wrong author, edit and invalid path refused");
  const inputs = Array.from({ length: 6 }, () => ({
    direction: 0,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
  }));
  const { painter } = await server.ssrLoadModule("/src/games/edition/draw.ts");
  function pixels(idea) {
    const result = [];
    const ctx = new Proxy(
      {
        canvas: { width: 128 },
        fillRect(x, y) {
          result.push([x, y, this.fillStyle]);
        },
      },
      {
        get(target, key) {
          return target[key] ?? (() => {});
        },
      },
    );
    // Record pattern drawing as well as the foreground silhouette. Production
    // placement and the patterned body are rendered in Chromium by play-object.
    globalThis.document = {
      createElement(tag) {
        assert.equal(tag, "canvas");
        return { getContext: () => ctx };
      },
    };
    // Node has no Canvas Path2D. Keep vector data in the same drawing trace
    // as the rectangles so changes to an inlay are visible to the comparison.
    const nativePath = globalThis.Path2D;
    globalThis.Path2D ??= class {
      constructor(data) {
        this.data = data;
      }
    };
    ctx.fill = (path) => {
      if (path?.data) result.push(["path", path.data, ctx.fillStyle]);
    };
    ctx.createPattern = () => idea.pattern;
    try {
      painter(ctx).icon(idea);
    } finally {
      if (!nativePath) delete globalThis.Path2D;
      delete globalThis.document;
    }
    return result;
  }
  const tools = {
    fabric: "scissors",
    stone: "pickaxe",
    ice: "pickaxe",
    glass: "hammer",
    wood: "saw",
    metal: "hacksaw",
  };
  function velocity(body, effect) {
    const { x, y } = body.linvel();
    const checks = {
      lift: y <= -349,
      glide: y === 65,
      brake: x === 40,
      east: x === 210,
      west: x === -10,
      drop: y >= 279,
    };
    assert(checks[effect], `expected ${effect}, got ${x},${y}`);
  }
  // Exercise every ordered pair in both traversal orders. Only one object is
  // near the racers. Signals, intrinsic traits and named reactions still cross.
  const pairs = river();
  let count = 0;
  try {
    pairs.lineUp();
    pairs.startRace();
    const runners = pairs.racers.map((r) => r.body);
    for (const body of runners) body.setTranslation({ x: 385, y: 210 }, true);
    for (const left of communityObjects.keys()) {
      pairs.drop(coursePiece(left), { x: 450, y: 210 });
      for (const right of communityObjects.keys()) {
        pairs.drop(coursePiece(right), { x: 580, y: 210 });
        const [a, b] = pairs.props;
        function resolve(order) {
          for (const body of runners) body.setLinvel({ x: 100, y: 160 }, true);
          const fired = react(order, runners);
          const speeds = runners.map((r) => [r.linvel().x, r.linvel().y]);
          assert(speeds.flat().every(Number.isFinite));
          for (const v of speeds) assert.deepEqual(v, speeds[0]);
          return [fired.get(a), fired.get(b), speeds[0]];
        }
        const result = resolve([a, b]);
        assert.deepEqual(result, resolve([b, a]), left + " + " + right);
        if (left === "building" && right === "shirt") {
          assert.deepEqual(
            result[0].map((r) => r[0]),
            ["near", "sound"],
          );
          assert.deepEqual(
            result[1].map((r) => r[0]),
            ["wind"],
          );
          assert.deepEqual(result[2], [100, 280]);
        }
        count++;
        pairs.remove(b);
      }
      pairs.remove(pairs.props[0]);
    }
    console.log(count, "ordered object pairs passed with six racers and reversed placement");
  } finally {
    pairs.dispose();
  }
  for (const [name, spec] of communityObjects) {
    const piece = coursePiece(name);
    assert(piece?.fixed && piece.word === name && courseNames.includes(name), name);
    for (const key of ["w", "h", "material"]) assert.equal(piece[key], spec[key], key);
    assert.equal(coursePiece("tiny " + name)?.word, name);
    const idle = pixels(piece);
    assert(idle.length >= 16);
    assert.notDeepEqual(
      idle,
      pixels({ ...piece, reacting: true }),
      "Activation must change the rendered frame",
    );
    const tool = describe(tools[spec.material]);
    assert(canCut(tool, piece));
    assert(!canCut(tool, describe("reinforced " + name)));
    const scene = river();
    try {
      scene.lineUp();
      scene.drop(piece, { x: 500, y: 230 });
      scene.startRace();
      const source = scene.props[0];
      const bodies = scene.racers.map((r) => r.body);
      assert.equal(bodies.length, 6);
      react([source], bodies);
      assert(!source.reacting, "No activation out of range");
      assert.equal(spec.tests.length, spec.rules.length);
      const covered = new Set();
      for (const [input, signal, effect] of spec.tests) {
        const trigger = Object.hasOwn(stimuli, input) ? stimuli[input] : "noun:" + input;
        covered.add(trigger);
        const nearby = trigger === "near";
        const probe = describe(nearby ? "block" : input);
        scene.drop(probe, { x: 520, y: 230 });
        const other = scene.props.at(-1);
        const fired = react([source, other], []);
        if (!nearby)
          assert.deepEqual(
            fired.get(source).find(([when]) => when === trigger),
            [trigger, signal, effect],
          );
        // Isolate the requested stimulus from extra traits (e.g. a metal fan).
        const sample = {
          ...other,
          metal: trigger === "metal",
          burning: trigger === "heat",
          flame: false,
          wet: trigger === "water",
          waterDrop: false,
          rain: false,
          airflow: trigger === "wind" ? 1 : 0,
          powerSource: trigger === "charge",
          energized: false,
          noise: trigger === "sound" ? 1 : 0,
          objectSpec: undefined,
        };
        for (const body of bodies) {
          body.setTranslation({ x: 500, y: 140 }, true);
          body.setLinvel({ x: 100, y: 160 }, true);
        }
        other.body.setLinvel({ x: 100, y: 160 }, true);
        const rules = react([source, sample], nearby ? bodies : []);
        assert.deepEqual(rules.get(source), [[trigger, signal, effect]], name);
        velocity(other.body, effect);
        if (nearby) for (const body of bodies) velocity(body, effect);
        scene.remove(other);
      }
      assert.equal(covered.size, spec.rules.length);
      const silent = { ...source, broken: true };
      assert(!react([silent], bodies).has(silent));
      assert(!silent.reacting);
      for (const b of bodies) b.setLinvel({ x: 0, y: 0 }, true);
      scene.race(inputs);
      assert(source.reacting);
      const v = bodies[0].linvel();
      for (const b of bodies) assert.deepEqual(b.linvel(), v);
      // Forward cascade, backward signal, same-layer echo and simultaneous pushes.
      for (const x of [640, 780]) scene.drop(piece, { x, y: 230 });
      const [a, b, c] = scene.props;
      a.metal = b.metal = c.metal = false;
      a.objectSpec = {
        ...spec,
        rules: [
          ["near", "wind", "glide"],
          ["wind", "sound", "lift"],
        ],
      };
      b.objectSpec = {
        ...spec,
        rules: [
          ["wind", "charge", "east"],
          ["heat", "metal", "brake"],
        ],
      };
      c.objectSpec = {
        ...spec,
        rules: [
          ["charge", "heat", "west"],
          ["wind", "wind", "brake"],
        ],
      };
      for (const order of [
        [a, b, c],
        [c, b, a],
      ]) {
        const trace = [];
        const fired = react(order, [bodies[0]], (layer) => trace.push(layer));
        assert.deepEqual(trace, [
          "snapshot",
          "direct",
          "metal",
          "water",
          "heat",
          "wind",
          "charge",
          "sound",
          "combine",
          "motion",
        ]);
        assert.deepEqual(
          fired.get(a).map((r) => r[0]),
          ["near"],
        );
        assert.deepEqual(
          fired.get(b).map((r) => r[0]),
          ["wind"],
        );
        assert.deepEqual(
          fired.get(c).map((r) => r[0]),
          ["charge"],
        );
        react(order, []);
        assert(
          order.every((p) => !p.reacting),
          "no stale signals",
        );
      }
      b.objectSpec = { ...spec, rules: [["wind", "wind", "east"]] };
      react([a, b, c], [bodies[0]]);
      assert(!c.reacting && b.reacting, "same layer cannot propagate");
      a.objectSpec = { ...spec, rules: [["near", "wind", "east"]] };
      b.objectSpec = { ...spec, rules: [["near", "heat", "west"]] };
      for (const body of bodies) {
        body.setTranslation({ x: 570, y: 230 }, true);
        body.setLinvel({ x: 30, y: 0 }, true);
      }
      react([b, a], bodies);
      for (const body of bodies) assert.equal(body.linvel().x, 30);
      console.log(
        name,
        spec.tests.length,
        "reactions, material, modifiers, six racers and propagation passed",
      );
    } finally {
      scene.dispose();
    }
  }
} finally {
  await server.close();
}
