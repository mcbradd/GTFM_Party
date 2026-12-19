// Exercise the same upstream dictionary, JSON imports, Rapier world and scoring
// as the production build. Run from the repository root with node scripts/chibinauts-check.mjs.
import assert from "node:assert/strict";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

await R.init();
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const load = (name) => vite.ssrLoadModule("/src/chibinauts/" + name + ".ts");
  const { world, hz } = await load("world");
  const { wheelAt } = await load("wheel");
  const { journey } = await load("journey");
  const { raceScores } = await vite.ssrLoadModule("/src/core/raceScores.ts");
  const seats = [0, 1, 2, 3, 4, 5];
  const coast = seats.map(() => 0);
  const recipe = (land, variant = 0, pieces = [], wooden = false) => ({
    land,
    variant,
    seed: land * 31 + variant + 1,
    pieces,
    wooden,
    version: "diagnostic",
  });
  const letter = (phrase, x, y, author = 0) => ({ phrase, x, y, author, facing: 1 });
  const stamp = (seat, phrase, x, y, target) => [seat, { phrase, x, y, facing: 1, target }];
  const step = (w, ticks, masks = coast) => {
    for (let i = 0; i < ticks; i++) w.advance(masks);
  };
  assert(wheelAt("cork", 3).landed);
  assert(!wheelAt("cork", 3).jammed);
  assert(wheelAt("log", 3).jammed && wheelAt("log", 3).splash);
  const heron = letter("sleepy magnetic heron", 576, 135, 2);
  const drum = letter("noisy floating drum", 416, 96, 3);
  for (const wooden of [false, true])
    for (const sound of ["", "padded drum", "silent drum", drum.phrase]) {
      const pieces = sound ? [heron, { ...drum, phrase: sound }] : [heron];
      const example = world(recipe(0, 0, pieces, wooden));
      step(example, 3 * hz);
      const state = example.view();
      const wakes = sound === drum.phrase;
      const pulls = wakes && !wooden;
      assert.equal(state.objects.find((o) => o.word === heron.phrase)?.asleep, !wakes, sound);
      assert.equal(state.active, !pulls, sound);
      if (pulls) {
        assert.equal(example.story.star, 2);
        assert.equal(example.story.other, 3);
        assert.match(example.story.detail, /Pearl.+Quill/);
      } else assert(!example.story?.title.includes("takes ferry"));
      example.dispose();
    }
  const field = world(recipe(0));
  const stamps = seats.map(() => 3),
    messages = seats.map(() => "");
  const print = (...requests) => field.print(new Map(requests), false, stamps, messages);
  print(stamp(0, "tiny crate", 182, 173), stamp(1, "tiny crate", 182, 173));
  assert.deepEqual(stamps, [3, 3, 3, 3, 3, 3], "Equal reach costs neither courier");
  print(stamp(0, "tiny crate", 182, 200));
  assert.deepEqual(stamps, [2, 3, 3, 3, 3, 3]);
  const crate = field.view().objects.find((o) => o.owner === 0);
  assert(crate);
  print(stamp(1, "blue", 182, 200, crate.id), stamp(2, "red", 182, 200, crate.id));
  assert.deepEqual(stamps, [2, 3, 3, 3, 3, 3], "Simultaneous edits use one shared state");
  print(stamp(2, "red", 182, 200, crate.id));
  const edited = field.view().objects.find((o) => o.id === crate.id);
  assert.equal(edited.owner, 0);
  assert.equal(edited.editor, 2);
  assert.deepEqual(stamps, [2, 3, 2, 3, 3, 3]);
  field.dispose();

  let deliveries = 0;
  for (let land = 0; land < 8; land++)
    for (let variant = 0; variant < 6; variant++) {
      const run = world(recipe(land, variant));
      const frames = [];
      for (let i = 0; i < 20 * hz && run.finish.includes(null); i++) {
        const input = seats.map((i) => run.cpu(i));
        frames.push(input);
        run.advance(input);
      }
      deliveries += run.finish.filter((t) => t !== null).length;
      if (run.finish.includes(null)) {
        console.warn("CPU misses at", land, variant, run.finish);
        // A missed race and a blocked path are different. Try each successful
        // no-print input trace on all six seats at once, including the maker.
        let reached = false;
        for (const i of seats) {
          if (run.finish[i] === null) continue;
          const retry = world(recipe(land, variant));
          for (const input of frames) retry.advance(seats.map(() => input[i]));
          reached = !retry.finish.includes(null);
          retry.dispose();
          if (reached) break;
        }
        assert(reached, "Could not verify all six can reach the exit at " + land + "/" + variant);
      }
      run.dispose();
    }
  console.log(deliveries + " no-print CPU deliveries across all 48 Fieldbook layouts");
  const legal = world(recipe(0));
  step(legal, 20 * hz);
  assert(legal.finish.every((t) => t === null));
  legal.dispose();
  assert.deepEqual(raceScores(2, [null, 40, 50, 20 * hz, null, 40]), [0, 4, 4, 2, 0, 4]);
  const outcomes = [];
  for (const route of [0, 1, 2]) {
    const match = journey("diagnostic", 24, route);
    match.state.seats = [];
    match.begin();
    const scores = seats.map(() => 0);
    for (let i = 0; i < 24; i++) {
      for (let frame = 0; frame < hz * 65 && match.state.phase !== "result"; frame++)
        match.advance();
      assert.equal(match.state.phase, "result");
      assert.equal(match.state.maker, i % 6);
      assert.equal(match.state.history.length, i + 1);
      const { finishes } = match.state.history[i];
      if (finishes.includes(null)) console.warn("Journey misses", route, i, finishes);
      outcomes.push(...finishes);
      raceScores(i % 6, finishes).forEach((n, k) => {
        scores[k] += n;
      });
      assert.deepEqual(match.state.scores, scores);
      match.next();
    }
    assert.deepEqual(match.state.scores, coast);
    assert.equal(match.state.maker, 0);
    match.dispose();
  }
  console.log(
    outcomes.filter((n) => n !== null).length +
      " of " +
      outcomes.length +
      " CPU finishes over three full 24-contest journeys",
  );
} finally {
  await vite.close();
}
