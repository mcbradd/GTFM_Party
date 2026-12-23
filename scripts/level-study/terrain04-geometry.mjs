// Fail closed on actual generated geometry before the first race tick.
export function verifyAcceptanceTerrain(g, seed, arm) {
  const check = (ok, detail) => {
    if (!ok) throw Error(`Terrain 04 ${arm} ${seed}: ${detail}`);
  };
  const generation = { original: 6, live: 7, prior9: 9, trial10: 10, zero24: 7, other104: 7 }[arm];
  check((g.generation ?? 6) === generation, "generation");
  const phase = (Math.floor(seed / 6) + seed) % 3;
  const offset =
    generation === 6
      ? 0
      : (arm === "zero24"
          ? [24, 92, 116]
          : arm === "other104"
            ? [0, 104, 124]
            : generation === 10
              ? [24, 104, 124]
              : [0, 92, 116])[phase];
  check((g.upperOffset ?? 0) === offset, "upper offset");
  const creek = g.path.creek;
  const k = (seed * 137 + Math.floor(seed / 6)) % 7;
  const width = 610 + k * 30 - (generation === 9 ? 120 : 0);
  check(creek.right - creek.left === width, "creek width");
  const log = g.path.solids.find((s) => s.kind === "log");
  const logCenter = (seed % 6) % 2 === 0 ? creek.left - 144 : creek.right + 176;
  check(log && log.x + log.width / 2 === logCenter, "log");
  check(g.path.sections.find((s) => s.kind === "log")?.x === logCenter, "log marker");
  const summit = g.ledges.at(-1);
  check(g.flag.x === summit.x + summit.width / 2 && g.flag.y === summit.y - 54, "flag");
  for (const shelf of g.shelves)
    for (const b of shelf.bearings ?? []) {
      if (b.foot === "bank" || b.foot === "bed") continue;
      check(
        g.shelves.some(
          (s) => s.y === b.floor && b.x - b.half >= s.x && b.x + b.half <= s.x + s.width,
        ),
        "bearing " + b.x,
      );
    }
  const decks = g.shelves.filter((s) => s.kind === "viaduct").sort((a, b) => b.y - a.y);
  check(decks.length === 6, "deck count");
  for (const [i, d] of decks.entries()) {
    check(d.width === (i === 0 && generation !== 6 ? 608 : 368), "deck width");
    check(d.x + d.width / 2 === g.mill + 218 + (i ? offset : 0), "deck center");
    if (i) {
      check(decks[i - 1].y - d.y === 375, "rise");
      const b = d.bearings.find((b) => b.floor === decks[i - 1].y);
      check(
        b && b.x - b.half >= decks[i - 1].x && b.x + b.half <= decks[i - 1].x + decks[i - 1].width,
        "upper bearing",
      );
      if (i === 1 && offset === 124)
        check(b.x + b.half === decks[0].x + decks[0].width, "boundary bearing");
    }
  }
}
