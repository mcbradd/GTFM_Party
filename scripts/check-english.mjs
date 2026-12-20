import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

import bnc from "./bnc-frequency.json" with { type: "json" };
import ewt from "./english-frequency.json" with { type: "json" };

assert.equal(Object.keys(bnc.NOUN).length, 536);
assert.equal(Object.keys(bnc.ADJ).length, 247);
const data = process.argv.includes("--bnc")
  ? bnc
  : {
      NOUN: { ...ewt.NOUN, ...bnc.NOUN },
      ADJ: { ...ewt.ADJ, ...bnc.ADJ },
    };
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
    ["dog", "running swift walking dynamic"],
    ["spring", "stiff"],
    ["apple", "sweet"],
    [
      "dog",
      "quick mobile tired dead afraid worried friendly helpful full interested fast warm slow live mad bright satisfied loving cozy hungry nervous electric angry electrical scared",
    ],
    ["ball", "set permanent stuck fixed frozen"],
    ["puppy", "adult"],
    [
      "dog",
      "anxious automated cowardly energetic furious greedy idle inquisitive motionless rideable selective shy skittish slowed supersonic timid vicious",
    ],
    ["car", "autonomous driving"],
    ["plank", "ice concrete"],
    ["fan", "inactive"],
    ["wall", "gated"],
    ["cat", "wild"],
    ["mudflat", "clean"],
    ["car", "right"],
    ["door", "open"],
    ["firefly", "dark"],
    ["bell", "quiet silent noiseless"],
    ["conveyor", "left"],
    [
      "dog",
      "aggressive attentive devoted brave dehydrated hostile mean curious express faithful loyal protective affectionate attached bold fed fussy picky pre-killed rapid tame terrified trusty",
    ],
    ["fan", "up calm down"],
    ["spring", "firm"],
    ["puppy", "mature"],
    ["zebra", "plain"],
  ])
    for (const word of words.split(" ")) examples[word] = noun;
  const edits = {
    awake: "sleeping dog",
    living: "dead dog",
    dull: "sparkly block",
    independent: "loyal dog",
    gentle: "scary dog",
    visible: "hidden block",
    closed: "open door",
    functional: "broken block",
    operational: "broken block",
    harmless: "sharp block",
    wary: "brave dog",
    cautious: "brave dog",
    indifferent: "loyal dog",
    comforting: "scary dog",
  };
  const idle = Array.from({ length: 6 }, () => ({
    direction: 0,
    jump: false,
    down: false,
    dropPressed: false,
    use: false,
    take: false,
  }));
  for (const noun of ["price", "result", "friend", "key", "button", "door", "chest"]) {
    const original = resolve(noun);
    const marked = resolve("excellent " + noun);
    assert(marked?.emblem, noun);
    for (const key of [
      "lootKind",
      "keyType",
      "courseControl",
      "doorway",
      "lootContainer",
      "pickupOnly",
      "trigger",
    ])
      assert.equal(marked[key], original[key], noun + " " + key);
  }
  assert.equal(resolve("slippery slope").art, "ramp");
  assert.equal(resolve("trotter").animal, "horse");
  assert.equal(resolve("checkerspot").concept, "animal");
  assert(resolve("vessel").waterRide);
  for (const drink of ["champagne", "margarita", "cocktail"]) {
    const serving = resolve("glass of " + drink);
    assert(serving.drinkable);
    assert.equal(serving.concept, "drink");
    assert.equal(serving.useKey, resolve(drink).useKey);
    const packed = resolve("a lunchbox with a glass of " + drink);
    assert.equal(resolve(packed.name).rewards[0].useKey, serving.useKey);
  }
  const lunch = resolve("a lunchbox with a mug of decaf iced coffee and a muffin");
  assert.deepEqual(
    resolve(lunch.name).rewards.map((item) => [item.word, item.caffeinated]),
    [
      ["mug of iced coffee", false],
      ["muffin", false],
    ],
  );
  assert(resolve("gravy").edible);
  assert.equal(resolve("mature puppy").word, "dog");
  assert.equal(resolve("rapid dog").speed, resolve("fast dog").speed);
  assert.equal(resolve("broken fan").airflow, 0);
  assert.equal(resolve("functional", resolve("broken fan")).airflow, resolve("fan").airflow);
  assert.equal(resolve("sharp block").cuts.includes("wood"), true);
  assert.equal(resolve("solar block").sensor, "sundial");
  assert(resolve("transparent block").opacity < 1);
  for (const name of ["meadowlark", "cuckoo", "redwing", "phoebe"])
    assert(resolve(name).flying, name);
  assert.equal(resolve("daphnia").animal, "shell");
  assert.equal(resolve("saithe").noun, "fish");
  assert.equal(resolve("whiting").noun, "fish");
  assert.equal(resolve("filibuster").concept, "law");
  assert.equal(resolve("pirate").miniature.role, "pirate");
  assert.equal(resolve("buster").concept, "risk");
  assert.equal(resolve("fives").concept, "sport");
  assert(resolve("skidoo").roadRide && resolve("skidoo").iceGrip);
  assert(resolve("wheeler").wheels);
  assert.equal(resolve("mesh").art, "net");
  assert.equal(resolve("balsa").material, "wood");
  assert.equal(resolve("chromium").material, "metal");
  assert.equal(resolve("wildflower").miniature.art, "flower");
  assert.equal(resolve("cloak").canopy, resolve("parachute").canopy);
  assert.equal(resolve("silk block").material, "fabric");
  assert.equal(resolve("ceramic block").material, "glass");
  assert(resolve("coloured block").painted);
  assert.equal(resolve("gated wall").doorway, true);
  for (const [original, variant] of [
    ["labor", "labour"],
    ["counseling", "counselling"],
    ["sulfur", "sulphur"],
    ["license", "licence"],
    ["organizer", "organiser"],
    ["honor", "honour"],
    ["tumor", "tumour"],
    ["flavor", "flavour"],
    ["privatization", "privatisation"],
    ["trousers", "trouser"],
    ["television", "telly"],
  ])
    assert.equal(resolve(variant).useKey, resolve(original).useKey, variant);
  assert(resolve("driving car").propelled);
  assert(resolve("swift dog").speed > resolve("dog").speed);
  assert.equal(resolve("living", resolve("dead dog")).sleeping, resolve("dog").sleeping);
  assert.equal(resolve("pond").drinkable, false);
  assert.equal(resolve("telly").lootKind, resolve("television").lootKind);
  for (const drink of ["brandy", "whisky"]) {
    assert.equal(resolve("glass of " + drink).useKey, resolve(drink).useKey);
    assert(resolve(drink).drinkable);
  }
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
    const subject = piece.miniature ?? piece;
    if (subject.role) assert(["person", "group"].includes(piece.concept), word);
    if (subject.animal) assert.equal(piece.concept, "animal", word);
    if (piece.concept === "person") assert.equal(piece.lootKind, "card", word);
    if (piece.concept === "drink") assert(piece.drinkable, word);
    if (piece.concept === "food") assert(piece.edible || piece.drinkable, word);
    if (piece.concept === "vehicle")
      assert(
        piece.wheels ||
          piece.flying ||
          piece.floating ||
          piece.thrust ||
          (piece.iceGrip && piece.roadRide),
        word,
      );
    if (piece.concept === "time") assert(piece.conveyor > 0, word);
    if (piece.concept === "risk") assert.equal(piece.friction, 0, word);
    if (piece.concept === "result") assert.equal(piece.lootKind, "gem", word);
    if (piece.lootKind === "card") assert.equal(piece.useKey, subject.useKey, word);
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
      if (piece.lootKind || (piece.pickupOnly && (piece.edible || piece.drinkable))) {
        const collect = (r) => r.body.setTranslation({ x: 500, y: 190 }, true);
        scene.racers.filter((_, seat) => seat % 2 === 0).forEach(collect);
        scene.race(idle);
        for (const [seat, runner] of scene.racers.entries()) {
          assert.equal(runner.snacks.has(prop), seat % 2 === 0, piece.name + " first wave " + seat);
        }
        scene.racers.filter((_, seat) => seat % 2 === 1).forEach(collect);
        scene.race(idle);
        assert(
          scene.racers.every((r) => r.snacks.has(prop)),
          piece.name + " second wave",
        );
      }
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
