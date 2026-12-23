import {
  bank,
  gap,
  generateTerrain,
  gravity,
  jumpSpeed,
  mapSeedCount,
  recoverySpeed,
} from "../src/games/edition/terrain.ts";

// Each bearing admitted below already has a path to the valley floor.
const seeds = process.argv.includes("--all-seeds") ? mapSeedCount : 128;
let count = 0,
  surfaces = 0;
for (let seed = 0; seed < seeds; seed++) {
  const { shelves, near, far, water, riverbed, shoals, start, path, ledges, flag, mill } =
    generateTerrain(seed, bank, gap, undefined, true, 10);
  const check = (ok, p) => {
    if (!ok) throw Error(JSON.stringify({ seed, p }));
  };
  const seen = [];
  const roots = shelves.filter((p) => p.bearings[0].floor >= bank && p.x < 980);
  check(
    !roots
      .map((s) => s.kind)
      .join()
      .startsWith("crag,pine,crag"),
    "retired opening",
  );
  check(
    shoals.length >= 4 &&
      shoals.every(
        (s) =>
          s.x >= near &&
          s.x + s.width <= far &&
          s.y > water &&
          s.y < riverbed &&
          s.bottom === riverbed &&
          (s.x + s.width < (near + far) / 2 || s.x > (near + far) / 2),
      ),
    "shoreline",
  );
  check(start.x < near && near < far && far < path.creek.left && path.creek.right < mill, path);
  check(
    far - near > 280 * ((2 * jumpSpeed) / gravity + 10 / 120) + 28 && far - near <= 342,
    "span",
  );
  check(
    water - bank > 44 &&
      water < riverbed &&
      path.creek.floor === riverbed &&
      riverbed - bank < recoverySpeed ** 2 / (2 * gravity) - 4,
    "recovery",
  );
  check(far - start.x <= 530 && near - start.x >= 175, "crossing and start space");
  check(
    path.creek.left - far >= 200 &&
      path.creek.right - path.creek.left >= 610 &&
      path.creek.right - path.creek.left <= 790,
    "dock and creek",
  );
  check(
    path.sections.every((s, i) => !i || s.x > path.sections[i - 1].x),
    "section order",
  );
  check(
    shelves.some(
      (p) =>
        p.kind === "crag" &&
        p.bearings.some((b) => b.foot === "bank" && Math.abs(start.x - b.x) <= 63),
    ),
    "quay grip",
  );
  check(
    path.solids.every((s) => s.x > far + 184 && s.x + s.width < mill),
    "approaches",
  );
  check(
    path.solids.every((s, _i, list) =>
      s.bottom === bank
        ? s.x + s.width <= path.creek.left || s.x >= path.creek.right
        : list.some((q) => q.y === s.bottom && q.x <= s.x && q.x + q.width >= s.x + s.width),
    ),
    path.solids,
  );
  for (const p of shelves) {
    if (p.kind === "balcony") continue;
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
      if (b.floor >= bank)
        check(
          b.floor ===
            ((l < far && r > near) || (l < path.creek.right && r > path.creek.left)
              ? riverbed
              : bank),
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
  let floor = seen.find((s) => s.kind === "mill");
  check(floor.kind === "mill", floor);
  for (const p of ledges) {
    check(
      Math.min(p.x + p.width, floor.x + floor.width) - Math.max(p.x, floor.x) > 100 &&
        floor.y > p.y &&
        floor.y - p.y <= 75,
      p,
    );
    floor = p;
  }
  check(
    flag.x > floor.x + 24 && flag.x < floor.x + floor.width - 24 && flag.y === floor.y - 54,
    flag,
  );
}
console.log({ seeds, count, surfaces });
