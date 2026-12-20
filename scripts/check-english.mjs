import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";
import data from "./english-frequency.json" with { type: "json" };

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const load = (name) => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { coursePiece: resolve, raceSuggestions } = await load("words");
  const { river, crossingPiece } = await load("river");
  assert.equal(crossingPiece("plan").word, "plan");
  assert.equal(raceSuggestions("plan", undefined, crossingPiece)[0], "plank");

  const { courseHash, openRace } = await load("raceLink");
  const examples = {};
  for (const [noun, words] of [
    ["apple", "sweet"],
    [
      "dog",
      "quick mobile tired dead afraid worried friendly helpful full interested fast warm slow live mad bright satisfied loving cozy hungry nervous electric angry electrical scared",
    ],
    ["ball", "set permanent stuck"],
    ["cat", "wild"],
    ["mudflat", "clean"],
    ["car", "right"],
    ["door", "open"],
    ["firefly", "dark"],
    ["bell", "quiet silent"],
    ["conveyor", "left"],
    ["fan", "up"],
    ["zebra", "plain"],
  ])
    for (const word of words.split(" ")) examples[word] = noun;
  const edits = { independent: "loyal dog", gentle: "scary dog", visible: "hidden block" };
  const idle = Array.from({ length: 6 }, () => ({
    direction: 0,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
  }));
  const cases = [];
  const inputs = [];
  assert.equal(resolve("pet").animal, resolve("dog").animal);
  assert.equal(resolve("reptile").animal, resolve("lizard").animal);
  assert.equal(resolve("dead cat").speed, 0);
  assert(resolve("quick car").speed > resolve("car").speed);
  assert(resolve("strong crate").reinforced);
  assert.equal(resolve("warm ice").cold, false);
  assert(resolve("electric block").powerSource);
  assert(resolve("bright block").glow > 0);
  assert.equal(resolve("stop").conveyor, 0);
  assert.equal(resolve("person").useKey, "person");
  const marked = resolve("good old american block");
  assert.equal(resolve(marked.name).emblem, "good old american");
  assert(marked.friction > resolve("block").friction);
  for (const word of Object.keys(data.NOUN)) {
    const piece = resolve(word);
    assert.equal(piece?.word, word, word);
    assert(piece.concept, word);
    cases.push(piece);
    inputs.push([word, piece.name]);
  }
  for (const word of Object.keys(data.ADJ)) {
    const parent = resolve(edits[word] ?? examples[word] ?? "block");
    const piece = edits[word] ? resolve(word, parent) : resolve(word + " " + parent.word);
    assert(piece?.modifiers.includes(word), word);
    assert(
      Object.keys(piece).some(
        (k) =>
          !["word", "modifiers", "name", "outputs", "useKey", "emblem"].includes(k) &&
          JSON.stringify(piece[k]) !== JSON.stringify(parent[k]),
      ),
      "No change " + word,
    );
    cases.push(piece);
    inputs.push([word + " " + parent.word, piece.name]);
  }
  console.log("Resolved", cases.length);
  for (const piece of cases) {
    const scene = river();
    try {
      scene.lineUp();
      assert(
        openRace(scene, courseHash([scene.terrain.index, null, [[piece.name, 500, 190]]])),
        piece.name,
      );
      const prop = scene.props[0];
      for (const k of [
        "word",
        "name",
        "w",
        "h",
        "handling",
        "emblem",
        "icon",
        "concept",
        "lootKind",
        "friction",
        "density",
        "modifiers",
      ])
        assert.deepEqual(prop[k], piece[k], piece.name + " " + k);
      assert(piece.w > 0 && piece.h > 0 && piece.density > 0 && piece.friction >= 0, piece.name);
      for (let seat = 0; seat < 6; seat++) assert(scene.buildCrossing(seat, "plank"));
      scene.startRace();
      for (const runner of scene.racers)
        runner.body.setTranslation({ x: 500, y: 190 - piece.h / 2 - 24 }, true);
      for (let t = 0; t < 12; t++) scene.race(idle);
      assert.equal(scene.racers.length, 6);
      for (const runner of scene.racers) {
        const v = runner.body.linvel();
        assert(Number.isFinite(v.x) && Number.isFinite(v.y), piece.name);
      }
    } finally {
      scene.dispose();
    }
  }
  console.log("Six-racer course round trips passed", cases.length);
  if (process.env.RELEASE_SHA) {
    const { checkEditor } = await import("./english-editor.mjs");
    await checkEditor(inputs);
  }
} finally {
  await server.close();
}
