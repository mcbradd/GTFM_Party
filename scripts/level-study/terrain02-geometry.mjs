/** Verify physical dimensions before accepting a terrain-only observation. */
export function verifyTerrain(g, seed, arm) {
  const check = (ok, detail) => {
    if (!ok) throw Error("Terrain preflight " + arm + " " + seed + " " + detail);
  };
  const generation = arm === "v6" ? 6 : 7;
  check(g.generation === generation, "generation");
  const phase = (Math.floor(seed / 6) + seed) % 3;
  const offsets =
    arm === "rightShift"
      ? [24, 104, 124]
      : arm === "mirrorUpper"
        ? [0, -92, -116]
        : arm === "compactUpper"
          ? [0, 68, 92]
          : [0, 92, 116];
  const offset = generation === 6 ? 0 : offsets[phase];
  check(g.upperOffset === offset, "upper offset");
  const creek = g.path.creek;
  const width =
    610 + ((seed * 137 + Math.floor(seed / 6)) % 7) * 30 - (arm === "minus120" ? 120 : 0);
  check(creek.right - creek.left === width, "creek width");
  const log = g.path.solids.find((s) => s.kind === "log");
  const shift = arm === "log72" ? 72 : 0;
  const logCenter = (seed % 6) % 2 === 0 ? creek.left - 144 + shift : creek.right + 176 - shift;
  check(log && log.x + log.width / 2 === logCenter, "log center");
  check(g.path.sections.find((s) => s.kind === "log")?.x === logCenter, "log marker");
  const summit = g.ledges.at(-1);
  check(g.flag.x === summit.x + summit.width / 2 && g.flag.y === summit.y - 54, "finish marker");
  for (const shelf of g.shelves)
    for (const bearing of shelf.bearings ?? []) {
      if (bearing.foot === "bank" || bearing.foot === "bed") continue;
      check(
        g.shelves.some(
          (s) =>
            s.y === bearing.floor &&
            bearing.x - bearing.half >= s.x - 0.01 &&
            bearing.x + bearing.half <= s.x + s.width + 0.01,
        ),
        "bearing " + bearing.x,
      );
    }
  const decks = g.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y);
  check(decks.length === 6, "deck count");
  for (const [i, deck] of decks.entries()) {
    const expected = i === 0 ? (generation === 6 ? 368 : 608) : arm === "wideUpper" ? 440 : 368;
    check(deck.width === expected, "deck " + i + " width " + deck.width);
    check(
      deck.x + deck.width / 2 ===
        g.mill + 218 + (i ? offset : arm === "landing48" && offset !== 0 ? 48 : 0),
      "deck " + i + " center",
    );
    if (i)
      check(
        decks[i - 1].y - deck.y === 375 + (i === 1 && arm === "lower24" ? 24 : 0),
        "deck " + i + " rise " + (decks[i - 1].y - deck.y),
      );
  }
}
