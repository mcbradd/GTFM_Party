import { resolve } from "./catalog.mjs";

export const idle = Array.from({ length: 6 }, () => ({
  direction: 0,
  jump: false,
  down: false,
  dropPressed: false,
  use: false,
  take: false,
  nextCargo: false,
  nextDevice: false,
}));
export function sample(body) {
  const p = body.translation(),
    v = body.linvel();
  return [p.x, p.y, v.x, v.y].map((x) => Math.round(x * 1000) / 1000);
}
function trial(g, row, p) {
  const scene = g.river();
  const at = { x: 500, y: 190 };
  const s = { tick: 0, failures: [], role: row.library ? "library fixture" : "maker" };
  const issue = (test, expected, actual) =>
    s.failures.push({ test, expected, actual, tick: s.tick });
  try {
    scene.lineUp();
    s.seed = scene.terrain.seed;
    if (row.library) scene.drop(p, at);
    else {
      s.link = g.courseHash([scene.terrain.index, null, [[p.name, at.x, at.y]]]);
      if (!g.openRace(scene, s.link)) {
        issue("reload", "one item after openRace", scene.props.length);
        if (!scene.props.length) scene.drop(p, at);
      }
    }
    const prop = scene.props[0];
    if (!prop) throw Error("missing placed object");
    for (const key of [
      "name",
      "word",
      "useKey",
      "w",
      "h",
      "material",
      "handling",
      "emblem",
      "icon",
      "concept",
      "lootKind",
      "friction",
      "density",
      "modifiers",
      "pattern",
      "color",
      "opacity",
      "airflow",
      "magnetic",
      "locked",
      "bouncy",
    ]) {
      if (JSON.stringify(prop[key]) !== JSON.stringify(p[key]))
        issue("round-trip " + key, p[key] ?? null, prop[key] ?? null);
    }
    if (!(p.w > 0 && p.h > 0 && p.density > 0 && p.friction >= 0))
      issue("physics", "positive size and density, nonnegative grip", [
        p.w,
        p.h,
        p.density,
        p.friction,
      ]);
    if (row.personal) {
      s.personal = scene.buildCrossing(0, row.input);
      if (!s.personal) {
        const clear = g.river();
        try {
          clear.lineUp();
          s.clearRetry = clear.buildCrossing(0, row.input);
          if (!s.clearRetry) issue("personal placement", "success on clear terrain", false);
        } finally {
          clear.dispose();
        }
      }
      if (s.personal) {
        const ownerCounts = scene.buildsBySeat.map((a) => a.length);
        if (ownerCounts.join() !== "1,0,0,0,0,0")
          issue("private placement", "P1 alone", ownerCounts);
        if (scene.buildsBySeat[0][0].name !== row.personal)
          issue("private name", row.personal, scene.buildsBySeat[0][0].name);
      }
    }
    scene.startRace();
    const racers = scene.racers;
    if (racers.length !== 6) issue("seats", 6, racers.length);
    const tick = () => {
      s.tick++;
      scene.race(idle);
      for (const [i, r] of racers.entries())
        if (!sample(r.body).every(Number.isFinite)) throw Error("nonfinite racer " + (i + 1));
      if (scene.props.includes(prop) && !sample(prop.body).every(Number.isFinite))
        throw Error("nonfinite item");
    };
    if (!row.library && (p.lootKind || (p.pickupOnly && (p.edible || p.drinkable)))) {
      s.pickup = [];
      for (let wave = 0; wave < 2; wave++) {
        racers.forEach((r, i) => {
          if (i % 2 === wave) r.body.setTranslation(at, true);
        });
        tick();
        const mask = racers.map((r) => Number(r.snacks.has(prop))).join("");
        s.pickup.push(mask);
        const target = wave ? "111111" : "101010";
        if (target !== mask) issue("pickup by seat", target, mask);
      }
    }
    const top = { x: at.x, y: at.y - p.h / 2 - 24 };
    for (const r of racers) r.body.setTranslation(top, true);
    for (let i = 0; i < 12; i++) tick();
    s.final = racers.map((r) => sample(r.body));
    s.item = scene.props.includes(prop) ? sample(prop.body) : "consumed";
    s.credit = racers.map((r) => [...r.assists]);
    scene.reset();
    s.remaining = scene.props.length;
    if (s.remaining) issue("reset", 0, s.remaining);
  } catch (e) {
    issue("simulation", "complete without exception", e.stack);
  } finally {
    scene.dispose();
  }
  return s;
}
export function simulate(g, rows) {
  const results = [];
  for (const row of rows) {
    if (row.id % 2000 === 0) console.log("Six racers", row.id);
    results.push(row.name ? trial(g, row, resolve(g, row)) : null);
  }
  return results;
}
