import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import R from "@dimforge/rapier2d-deterministic-compat";
import { createServer } from "vite";

globalThis.location = new URL("https://mcbradd.github.io/GTFM_Party/");
await R.init();
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const load = (path) => server.ssrLoadModule(`/src/${path}.ts`);
  const { settlements, challenge, commissions, verifiesCommission } = await load(
    "chibinauts/product/catalog",
  );
  const { validCourse, normalizedCourse } = await load("games/edition/savedCourse");
  const { courseHash } = await load("games/edition/raceLink");
  const tasks = settlements.flatMap((_, i) => commissions(i));
  assert.equal(tasks.length, 48);
  // JSON.stringify of the 48 ordered { id, hash, briefing, title } records
  // exported by the original Chibinauts catalog at 0dc15b99.
  assert.equal(
    createHash("sha256").update(JSON.stringify(tasks)).digest("hex"),
    "da5c8b477f559f2c30efb85dd199b1884b1d1f7ff2f3754b1975adf7700d76af",
  );
  for (const { id, hash } of tasks) {
    const [station, variant] = id.split(".").map(Number);
    assert.match(hash, /^#race=7\./);
    assert.equal(challenge(station, variant).hash, hash);
    const verify = (actual) => verifiesCommission(actual, station, variant);
    assert.ok(validCourse(hash), id);
    assert.ok(verify(normalizedCourse(hash)), id);
    assert.equal(verify(hash.replace("#race=7.", "#race=11.")), false, id);
    const [seed, parcel, pieces, bell] = JSON.parse(decodeURIComponent(hash.slice(8)));
    assert.equal(verify(courseHash([seed + 6, parcel, pieces], bell, 0, 7)), false, id);
    if (bell) assert.equal(verify(courseHash([seed, parcel, pieces], false, 0, 7)), false, id);
    if (parcel !== null)
      assert.equal(verify(courseHash([seed, null, pieces], bell, 0, 7)), false, id);
    if (pieces.length) {
      const moved = structuredClone(pieces);
      moved[0][1] += 1;
      const changed = courseHash([seed, parcel, moved], bell, 0, 7);
      assert.ok(validCourse(changed), id);
      assert.equal(verify(changed), false, id);
    }
  }
  const extra = courseHash([6, null, [["tiny fixed crate", 220, 294.75]]], false, 0, 7);
  assert.ok(verifiesCommission(extra, 0, 0), "allow a legal addition");
  for (const [station, variant] of [
    [-1, 0],
    [8, 0],
    [0, 6],
    [0, 0.5],
    ["0", 0],
    [0, "0"],
  ]) {
    assert.equal(challenge(station, variant), undefined);
    assert.equal(verifiesCommission(tasks[0].hash, station, variant), false);
  }
  assert.equal(verifiesCommission("#race=7.%", 0, 0), false);
  console.log(
    "H21: 48 historical courses, current replay reader, objective and support checks passed",
  );
  const { trialPhrase, importedCourse } = await load("chibinauts/product/catalog");
  const { coursePiece } = await load("games/edition/words");
  const trials = [
    "cork",
    "log",
    "iron drum",
    "floating drum",
    "noisy drum",
    "padded drum",
    "iron ladder",
    "wooden ladder",
    "tiny crate",
    "fixed tiny crate",
  ];
  for (const phrase of trials) {
    const hash = trialPhrase(phrase);
    assert.match(hash, /^#race=7\./, phrase);
    const replay = normalizedCourse(hash);
    assert.ok(replay, phrase);
    const [, , pieces] = JSON.parse(decodeURIComponent(replay.slice(8)));
    assert.deepEqual(
      pieces.map(([name]) => name),
      [coursePiece(phrase).name],
      phrase,
    );
  }
  for (const phrase of ["", "heavy drum", "no such course piece"]) {
    assert.equal(
      trialPhrase(phrase),
      "",
      "refuse an unsupported trial without opening an empty scene",
    );
  }

  const archived = { seed: 1, variant: 0, pieces: [{ phrase: "tiny crate" }] };
  const original = importedCourse(archived);
  assert.deepEqual(original, {
    hash: "#race=7.%5B6%2Cnull%2C%5B%5B%22tiny%20fixed%20crate%22%2C185%2C292.75%5D%5D%2Cfalse%2C0%5D",
    migrated: 1,
    original: 1,
  });
  assert.ok(validCourse(original.hash));
  const repeated = importedCourse({
    ...archived,
    pieces: [...archived.pieces, ...archived.pieces],
  });
  assert.equal(repeated.original, 2);
  assert.equal(repeated.migrated, 1, "Studio cannot accept a repeated word");
  assert.equal(repeated.hash, original.hash);
  const partial = importedCourse({
    ...archived,
    seed: -1,
    variant: 5,
    pieces: [...archived.pieces, null],
  });
  assert.equal(partial.migrated, 1);
  assert.equal(partial.original, 2);
  assert.ok(validCourse(partial.hash));
  assert.match(partial.hash, /^#race=7\.%5B393215%2C/);
  for (const broken of [
    null,
    { seed: 0.5 },
    { variant: 6 },
    { pieces: Array(7).fill({}) },
    { pieces: [{}] },
  ]) {
    assert.equal(importedCourse(broken && { ...archived, ...broken }), undefined);
  }
  console.log("H21: all 10 Index trials contain the requested piece. Archived imports validated.");
} finally {
  await server.close();
}
