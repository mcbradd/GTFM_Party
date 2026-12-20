import { registerHooks } from "node:module";
registerHooks({
  resolve(name, context, next) {
    return next(name === "./collapse" ? "./collapse.ts" : name, context);
  },
});
const { generateTerrain } = await import("../src/games/edition/terrain.ts");
// Replay every supported room seed with all six makers. Checking joins
// bottom up means every accepted parent already has a path to ground.
let count = 0,
  surfaces = 0;
for (let seed = 0; seed < 65536 * 6; seed++) {
  const { shelves, near, far, path, ledges } = generateTerrain(seed, 320, 320);
  const check = (ok, p) => {
    if (!ok) throw Error(JSON.stringify({ seed, p }));
  };
  const seen = [];
  check(
    path.solids.every((s, _i, list) =>
      s.bottom === 320
        ? s.x + s.width <= path.creek.left || s.x >= path.creek.right
        : list.some((q) => q.y === s.bottom && q.x <= s.x && q.x + q.width >= s.x + s.width),
    ),
    path.solids,
  );
  for (const p of shelves) {
    check(p.bearings.length === (p.kind === "left" ? 2 : 1), p);
    check(
      !seen.some((q) => Math.abs(p.y - q.y) < 60 && p.x < q.x + q.width && q.x < p.x + p.width),
      p,
    );
    for (const b of p.bearings) {
      check(b.floor > p.y + 90 && b.x >= p.x && b.x <= p.x + p.width, p);
      if (["viaduct", "crag", "mill", "arch", "stones"].includes(p.kind))
        check(!["left", "pine"].includes(b.foot), p);
      const l = b.x - b.half,
        r = b.x + b.half;
      if (b.floor >= 320)
        check(
          b.floor ===
            ((l < far && r > near) || (l < path.creek.right && r > path.creek.left) ? 416 : 320),
          p,
        );
      else
        check(
          seen.some((q) => q.kind === b.foot && q.y === b.floor && q.x <= l && q.x + q.width >= r),
          p,
        );
      count++;
    }
    seen.push(p);
    surfaces++;
  }
  check(
    shelves.some((p) => p.kind === "left" && p.width === 710),
    seed,
  );
  check(
    shelves.some((p) => p.kind === "arch" && p.bearings[0].floor - p.y === 144),
    seed,
  );
  let floor = shelves.at(-1);
  check(floor.kind === "mill", floor);
  for (const p of ledges) {
    check(
      Math.min(p.x + p.width, floor.x + floor.width) - Math.max(p.x, floor.x) > 100 &&
        p.y < floor.y,
      p,
    );
    floor = p;
  }
}
console.log({ seeds: 65536 * 6, count, surfaces });
