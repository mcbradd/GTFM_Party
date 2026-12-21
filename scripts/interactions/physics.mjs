import { idle, sample } from "../item-qa/simulation.mjs";

// Only omit identity and presentation fields from this isolated release.
// Tool dispatch and world queries are exercised separately for every spelling.
export function physicalKey(p, mode, role) {
  const { word, name, useKey, emblem, icon, pattern, color, opacity, miniature, plural, ...body } =
    p;
  return JSON.stringify([
    mode,
    role,
    ["moon", "planet", "jet"].includes(word) ? word : null,
    !!miniature,
    body,
  ]);
}
export function release(g, input, p, mode, role, seat, y) {
  const s = g.river(undefined, undefined, undefined, g.courseBounds, 0);
  const checks = [];
  const trace = { input, mode, role, seat, y, checks };
  const check = (name, expected, actual) => checks.push({ name, expected, actual });
  try {
    s.lineUp();
    const built = mode === "shared" || mode === "private";
    if (built) check("build", true, s.buildCrossing(seat, input, mode === "shared"));
    else s.drop(p, { x: 500, y });
    s.startRace();
    const item = built ? s.buildsBySeat[seat][0] : s.props[0];
    check("creator", built ? seat : null, item.creator ?? null);
    check("visibility", mode !== "private", s.props.includes(item));
    const eligible = p.handling === "carry" && !p.pickupOnly;
    check(
      "carry access",
      s.racers.map((_, i) => eligible && (mode !== "private" || i === seat)),
      s.racers.map((_, i) => s.carryables(i).includes(item)),
    );
    check(
      "shared objective",
      !!(
        !built &&
        p.fixed &&
        p.pickupOnly &&
        (p.lootKind || p.lootContainer || p.drinkable || p.edible)
      ),
      !!s.isCollectible(item),
    );
    const loose = ["flight", "float", "sink"].includes(role);
    if (loose) item.body.setTranslation({ x: 500, y }, true);
    trace.start = sample(item.body);
    const tick = (n) => {
      for (let i = 0; i < n; i++) {
        s.race(idle);
        if (!item.body.isValid()) break;
      }
    };
    tick(4);
    trace.early = sample(item.body);
    if (loose) {
      tick(141);
      const [x, end] = sample(item.body);
      const bank = x - p.w / 2 <= s.terrain.near || x + p.w / 2 >= s.terrain.far;
      if (role === "flight") check("clear water", true, end < g.water);
      else {
        check("gravity", true, end > y + 20 || (bank && Math.abs(end + p.h / 2 - g.bank) < 2));
        const foot = end + p.h / 2;
        if (role === "float" && !bank) {
          if (p.diving && p.speed) check("dive", true, foot >= g.riverbed - 2);
          else
            check(
              "buoyant",
              true,
              foot < g.riverbed - 1 && (p.jumpSpeed > 0 || foot >= g.water - 12),
            );
        }
      }
    } else {
      tick(8);
      check("anchored", trace.start.slice(0, 2), sample(item.body).slice(0, 2));
      if (mode === "maker" && p.pickupOnly && (p.lootKind || p.edible || p.drinkable)) {
        const mask = () => s.racers.map((r) => Number(r.snacks.has(item))).join("");
        check("out of reach", "000000", mask());
        for (let wave = 0; wave < 2; wave++) {
          for (const [i, r] of s.racers.entries())
            if (i % 2 === wave) r.body.setTranslation(item.body.translation(), true);
          tick(1);
          check("collect " + wave, wave ? "111111" : "101010", mask());
        }
      }
    }
    trace.end = sample(item.body);
    check(
      "finite",
      true,
      s.racers.length === 6 &&
        s.racers.every((r) => sample(r.body).every(Number.isFinite)) &&
        trace.end.every(Number.isFinite),
    );
    s.reset();
    check("cleanup", 0, s.props.length);
  } catch (e) {
    check("exception", "none", e.message);
  } finally {
    s.dispose();
  }
  return trace;
}
