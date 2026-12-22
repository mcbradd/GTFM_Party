// Exercise the host, including every equipped synonym and both item visibility settings.
import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const load = (name) => server.ssrLoadModule("/src/games/edition/" + name + ".ts");
  const { river, courseBounds, crossingPiece } = await load("river");
  const { tools, hooks, firesLine } = await load("raceTools");
  const { coursePiece, creationWords, makerWords, levelWords } = await load("words");
  const request = (phrase) => {
    const piece = crossingPiece(phrase);
    assert.ok(piece, phrase);
    return creationWords(piece, phrase);
  };
  for (const shared of [false, true]) {
    const s = river(undefined, undefined, undefined, courseBounds, 68346);
    s.lineUp();
    s.startRace();
    try {
      const build = (seat, phrase) => s.buildCrossing(seat, phrase, shared);
      assert.ok(build(0, "equip fan"));
      assert.ok(build(0, "equip pump"));
      s.race(s.racers.map(() => ({ direction: 0, jump: false, use: false, take: false })));
      assert.ok(s.buildsBySeat[0].every(item => item.spent));
      for (let seat = 0; seat < 6; seat++) {
        for (const phrase of ["equip fan", "equip pump", "air vent", "water pump", "fire hose"])
          assert.equal(build(seat, phrase), false, phrase);
      }
      assert.equal(s.buildsBySeat.flat().length, 2);
      assert.ok(build(4, "equip steps"));
      assert.equal(build(5, "ladder"), false);
      assert.ok(build(3, "climbing chalk"));
      for (const seat of [0, 3, 5]) {
        assert.equal(build(seat, "equip glove"), false);
        assert.equal(build(seat, "ice pick"), false);
      }
    } finally {
      s.dispose();
    }
  }

  const groups = [
    ...Object.values(tools).map(names => names.map(name => "equip " + name)),
    ["plane", "flying bus", "winged wagon", "wheeled winged crate"],
    ["amphibious crate", "kayak"],
    ["amphibious crate", "truck"],
    ["wheeled water pump", "equip hose"],
    ["winged stallion", "horse"],
    ["bouncy bridge", "conveying platform", "plank"],
    ["fixed apple", "coffee", "edible crate"],
    ["equip wheel", "spare tire"],
    ["equip swimsuit", "fins"],
    ["equip gloves", "claws", "string", "rope gun"],
    ["climbing chalk", "blue gloves", ...tools.climb.map(name => "equip " + name),
      ...hooks.filter(name => !firesLine(name))],
    ["rock", "boulder", "climbable crate"],
    ["horse", "stallion"],
    ["magnet", "electromagnet"],
  ];
  for (const group of groups) {
    for (const first of group) {
      const level = levelWords();
      assert.ok(level.claim(4, request(first)), first);
      for (const next of group) {
        const words = request(next);
        assert.ok(level.conflicts(words).some(c => c.seat === 4), first + " then " + next);
        assert.equal(level.claim(0, words), false);
      }
    }
  }
  // Maker layouts and container contents compete with the same personal actions.
  for (const [made, attempt] of [
    ["fire hydrant", "equip hose"],
    ["chest with an apple", "fixed pizza"],
    ["winged bicycle for each racer", "plane"],
    ["climbing chalk for each racer", "equip claws"],
    ["blue gloves", "climbing chalk"],
  ]) {
    const level = levelWords();
    const piece = coursePiece(made);
    assert.ok(piece, made);
    assert.ok(level.claim(2, makerWords([piece])[0]));
    assert.equal(level.claim(2, request(attempt)), false, made + " then " + attempt);
  }
  const level = levelWords();
  assert.ok(level.claim(0, request("kayak")));
  assert.equal(level.claim(1, request("amphibious crate")), false);
  assert.ok(level.claim(1, request("truck")), "A rejected hybrid must not spend its other class");
  assert.ok(level.claim(3, request("equip bike")), "Pedalling is distinct from driving");
  assert.ok(level.claim(4, request("plane")));
  assert.ok(level.claim(5, request("jetpack")), "A plane does not inherit a jet's second action");
  assert.ok(level.claim(3, request("climbing chalk")));
  assert.ok(level.claim(4, request("climbing rope")), "A loose coil does not supply grip");
  console.log("Six seats, both visibility settings and", groups.length, "build groups passed");
} finally {
  await server.close();
}
